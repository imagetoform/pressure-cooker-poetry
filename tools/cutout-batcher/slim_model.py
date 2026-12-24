"""Rewrite the published BiRefNet file so it fits on an ordinary PC.

The published export spells out each deformable convolution as about a hundred small steps, which need up to 12 GB of
memory while cutting. ONNX has a single DeformConv step that does the same sum. This swaps them in: same weights, same answer.
"""
import onnx
from onnx import helper


def slim(src, dst):
    m = onnx.load(src)
    groups = {}
    for n in m.graph.node:
        if "/atrous_conv/" in n.name:
            groups.setdefault(n.name.split("/atrous_conv/")[0] + "/atrous_conv/", []).append(n)
    if len(groups) != 20:
        raise SystemExit("Unexpected model layout: %d deformable layers, wanted 20" % len(groups))
    shape = {i.name: list(i.dims) for i in m.graph.initializer}
    readers = {}
    for n in m.graph.node:
        for i in n.input:
            readers.setdefault(i, []).append(n.name)
    swap, drop = {}, set()
    for k, ns in groups.items():
        by = {n.name[len(k):]: n for n in ns}
        inside = {n.name for n in ns}
        out = [o for n in ns for o in n.output if any(r not in inside for r in readers.get(o, []))]
        weight = [i for n in ns for i in n.input if i.endswith("regular_conv.weight")]
        bias = [i for n in ns for i in n.input if i.endswith("regular_conv.bias")]
        mul = by["Mul"]
        keep = {"offset_conv/Conv", "modulator_conv/Conv", "Sigmoid", "Mul"}
        keep |= {c for c, n in by.items() if n.op_type == "Constant" and n.output[0] in mul.input}
        if len(out) != 1 or len(weight) != 1 or by["Sigmoid"].output[0] not in mul.input:
            raise SystemExit("Unexpected layer: " + k)
        w = shape[weight[0]]
        new = helper.make_node("DeformConv", [by["offset_conv/Conv"].input[0], weight[0], by["offset_conv/Conv"].output[0], bias[0] if bias else "", mul.output[0]],
                               out, name=k + "DeformConv", kernel_shape=w[2:], pads=[w[2] // 2, w[3] // 2] * 2, strides=[1, 1])
        drop |= {n.name for c, n in by.items() if c not in keep}
        swap[ns[-1].name] = new
    nodes = []
    for n in m.graph.node:
        if n.name not in drop:
            nodes.append(n)
        if n.name in swap:
            nodes.append(swap[n.name])
    del m.graph.node[:]
    m.graph.node.extend(nodes)
    onnx.save(convert(m), dst)


def convert(m):
    """Version 17 to 19 by hand: of the steps this model uses, only ReduceMean and Split changed how they are written."""
    for n in m.graph.node:
        for a in list(n.attribute):
            if n.op_type.startswith("Reduce") and n.op_type != "ReduceSum" and a.name == "axes":
                name = n.name + "_axes"
                m.graph.initializer.append(helper.make_tensor(name, onnx.TensorProto.INT64, [len(a.ints)], list(a.ints)))
                n.input.append(name)
                n.attribute.remove(a)
        if n.op_type == "Split" and len(n.input) < 2:
            n.attribute.append(helper.make_attribute("num_outputs", len(n.output)))
    m.opset_import[0].version = 19
    return m
