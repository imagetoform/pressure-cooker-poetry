"""Cutout Batcher: catch pictures while you browse, cut them out, split them into pieces, trace them to vectors.

    python app.py                 the window
    python app.py --check DIR     cut and trace every picture in DIR without a window, to test a build
"""
import multiprocessing
import os
import queue
import sys
import threading
import time
import traceback
from pathlib import Path

import numpy as np
from PIL import Image
from PySide6 import QtCore, QtGui, QtSvg, QtWidgets
from PySide6.QtCore import Qt, Signal

import batch as B
import cutter
import sources
import vector

NAME = "Cutout Batcher"
SMALL = 700             # copying a picture under this many pixels gets a warning
HOWS = [("Decide for me", "auto"), ("Find the subject (photos, paintings)", "subject"), ("Remove flat paper (ink, lettering, flash sheets)", "paper"),
        ("Keep the whole picture", "whole")]
SPLITS = [("Separate pieces", .012), ("Separate pieces, packed close", .004), ("One piece", 0)]
VECS = [("Trace everything", "all"), ("Trace flat inked art only", "clean"), ("No vectors", "off")]
MATS = [("Grey", "#8d918c"), ("White", "#ffffff"), ("Black", "#0c0c0c"), ("Pink", "#ff5ac8")]
CSS = """
* { font-family: 'Segoe UI', sans-serif; font-size: 13px; color: #ece9e2; }
QMainWindow, QDialog, QMessageBox, QInputDialog { background: #262724; }
QWidget#side { background: #30312d; }
QLabel#h { font-size: 15px; font-weight: 700; }
QLabel#big { font-size: 22px; font-weight: 700; }
QLabel#dim { color: #b9b6ac; }
QPushButton, QComboBox, QLineEdit { background: #45463f; border: 1px solid #5d5e55; border-radius: 3px; padding: 7px 10px; min-height: 18px; }
QPushButton:hover, QComboBox:hover { background: #54554c; }
QPushButton:focus, QComboBox:focus, QLineEdit:focus, QListWidget:focus, QCheckBox:focus { border: 2px solid #ffd23a; }
QPushButton:disabled { color: #8a887f; background: #383934; }
QPushButton#catch { font-weight: 700; padding: 11px; text-align: left; }
QPushButton#catch:checked { background: #ffd23a; color: #17170f; border-color: #ffd23a; }
QPushButton#mat:checked { background: #ece9e2; color: #17170f; }
QComboBox QAbstractItemView { background: #45463f; selection-background-color: #ffd23a; selection-color: #17170f; }
QListWidget { background: #262724; border: 2px solid transparent; }
QScrollBar:vertical { background: #262724; width: 12px; }
QScrollBar::handle:vertical { background: #5d5e55; border-radius: 4px; min-height: 40px; }
QScrollBar::add-line, QScrollBar::sub-line, QScrollBar::add-page, QScrollBar::sub-page { background: none; height: 0; }
QListWidget::item { border-radius: 3px; padding: 4px; }
QListWidget::item:selected { background: #ffd23a; color: #17170f; }
QToolTip { background: #17170f; color: #ece9e2; border: 0; padding: 5px; }
QProgressBar { background: #45463f; border: 0; height: 6px; border-radius: 3px; }
QProgressBar::chunk { background: #ffd23a; border-radius: 3px; }
QSplitter::handle { background: #30312d; }
"""


def documents():
    return Path(QtCore.QStandardPaths.writableLocation(QtCore.QStandardPaths.DocumentsLocation) or Path.home())


def pixmap(a):
    a = np.ascontiguousarray(a)
    return QtGui.QPixmap.fromImage(QtGui.QImage(a.data, a.shape[1], a.shape[0], a.shape[1] * 4, QtGui.QImage.Format_RGBA8888).copy())


def png(image):
    b = QtCore.QBuffer()
    b.open(QtCore.QIODevice.WriteOnly)
    image.save(b, "PNG")
    return bytes(b.data())


def photoshop():
    if sys.platform != "win32":
        return None
    import winreg
    try:
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\Photoshop.exe") as k:
            p = winreg.QueryValue(k, None).strip('"')
            return p if os.path.exists(p) else None
    except OSError:
        return None


def calm():
    vector.cv2.setNumThreads(1)


class Lane:
    """Background workers sharing one queue. Jobs start in order; each reports back on the window's thread."""
    def __init__(self, done, workers=1):
        self.q, self.done, self.busy = queue.Queue(), done, 0
        for _ in range(workers):
            threading.Thread(target=self.run, daemon=True).start()

    def put(self, fn, then):
        self.busy += 1
        self.q.put((fn, then))

    def run(self):
        while True:
            fn, then = self.q.get()
            try:
                r = (fn(), None)
            except sources.Refused as e:
                r = (None, str(e))
            except multiprocessing.TimeoutError:
                r = (None, "It took too long.")
            except Exception as e:
                traceback.print_exc()
                r = (None, "%s" % e or type(e).__name__)
            self.done.emit(self, then, r)


class Canvas(QtWidgets.QWidget):
    """Shows a picture fitted to the space. In box mode, dragging marks an area to cut."""
    boxed = Signal(QtCore.QRectF)

    def __init__(self):
        super().__init__()
        self.setMinimumSize(260, 260)
        self.pm = self.svg = None
        self.mat, self.boxing, self.a, self.b = QtGui.QColor(MATS[0][1]), False, None, None

    def show_picture(self, pm=None, svg=None):
        self.pm, self.svg, self.a = pm, svg, None
        self.update()

    def box_mode(self, on):
        self.boxing, self.a = on, None
        self.setCursor(Qt.CrossCursor if on else Qt.ArrowCursor)
        self.update()

    def area(self):
        s = self.svg.defaultSize() if self.svg else self.pm.size() if self.pm else None
        if not s or s.isEmpty():
            return None
        t = QtCore.QSizeF(s).scaled(QtCore.QSizeF(self.width() - 24, self.height() - 24), Qt.KeepAspectRatio)
        return QtCore.QRectF((self.width() - t.width()) / 2, (self.height() - t.height()) / 2, t.width(), t.height())

    def paintEvent(self, _):
        p = QtGui.QPainter(self)
        p.setRenderHints(QtGui.QPainter.Antialiasing | QtGui.QPainter.SmoothPixmapTransform)
        p.fillRect(self.rect(), self.mat)
        r = self.area()
        if r and self.svg:
            self.svg.render(p, r)
        elif r:
            p.drawPixmap(r, self.pm, QtCore.QRectF(self.pm.rect()))
        if self.a and self.b:
            p.setPen(QtGui.QPen(QtGui.QColor("#17170f"), 4))
            p.drawRect(QtCore.QRectF(self.a, self.b))
            p.setPen(QtGui.QPen(QtGui.QColor("#ffd23a"), 2))
            p.drawRect(QtCore.QRectF(self.a, self.b))

    def mousePressEvent(self, e):
        if self.boxing and self.pm:
            self.a = self.b = e.position()

    def mouseMoveEvent(self, e):
        if self.a:
            self.b = e.position()
            self.update()

    def mouseReleaseEvent(self, _):
        r = self.area()
        if not self.a or not r:
            return
        q = QtCore.QRectF(self.a, self.b).normalized().intersected(r)
        self.a = None
        self.update()
        if q.width() > 8 and q.height() > 8:
            self.boxed.emit(QtCore.QRectF((q.x() - r.x()) / r.width(), (q.y() - r.y()) / r.height(), q.width() / r.width(), q.height() / r.height()))


class Toast(QtWidgets.QLabel):
    """A small note in the corner of the screen, so you know a copy was caught while you're in the browser."""
    def __init__(self):
        super().__init__(None, Qt.ToolTip | Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.setStyleSheet("background:#ffd23a;color:#17170f;font-size:16px;font-weight:700;padding:14px 20px")
        self.t = QtCore.QTimer(self, singleShot=True, interval=1600)
        self.t.timeout.connect(self.hide)

    def say(self, s):
        self.setText(s)
        self.adjustSize()
        g = QtWidgets.QApplication.primaryScreen().availableGeometry()
        self.move(g.right() - self.width() - 24, g.bottom() - self.height() - 24)
        self.show()
        self.t.start()


class Window(QtWidgets.QMainWindow):
    job_done = Signal(object, object, object)
    more = Signal(object, object)               # a picture arriving from a worker: (bytes, details)

    def __init__(self, home=None, settings=None):
        super().__init__()
        self.home = Path(home or documents() / "PCP Library" / "cutouts")
        self.set = settings or QtCore.QSettings("PressureCookerPoetry", "CutoutBatcher")
        self.setWindowTitle(NAME)
        self.resize(1320, 820)
        self.setAcceptDrops(True)
        self.subject = cutter.Subject()
        self.job_done.connect(self.finish)
        self.more.connect(self.take)
        # tracing runs in its own processes: inside this one it would freeze the window
        n = max(1, min(4, (os.cpu_count() or 2) // 2))
        self.pool = multiprocessing.get_context("spawn").Pool(n, calm)
        self.cutting, self.tracing, self.fetching = Lane(self.job_done), Lane(self.job_done, n), Lane(self.job_done)
        self.toast, self.batch, self.rows, self.seen_files, self.own_copy = Toast(), None, {}, set(), 0
        self.build()
        QtWidgets.QApplication.clipboard().dataChanged.connect(self.copied)
        QtWidgets.QApplication.instance().applicationStateChanged.connect(lambda s: s == Qt.ApplicationActive and self.look_for_edits())
        self.watch = QtCore.QTimer(self, interval=1500)
        self.watch.timeout.connect(self.look_in_folder)
        self.open_batch(self.home / time.strftime("loose %Y-%m-%d"))

    # ---- the window ----
    def build(self):
        def btn(text, fn, tip="", name=""):
            b = QtWidgets.QPushButton(text)
            b.clicked.connect(fn)
            b.setToolTip(tip)
            b.setObjectName(name)
            return b

        def label(t, name=""):
            w = QtWidgets.QLabel(t, wordWrap=True)
            w.setObjectName(name)
            return w

        def choice(options, key):
            c = QtWidgets.QComboBox()
            for t, v in options:
                c.addItem(t, v)
            c.setCurrentIndex(min(len(options) - 1, max(0, int(self.set.value(key, 0)))))
            c.currentIndexChanged.connect(lambda i: self.set.setValue(key, i))
            return c

        side = QtWidgets.QWidget(objectName="side")
        side.setFixedWidth(300)
        v = QtWidgets.QVBoxLayout(side)
        v.setContentsMargins(18, 16, 18, 16)
        v.setSpacing(8)
        self.batch_name = label("", "big")
        v.addWidget(self.batch_name)
        row = QtWidgets.QHBoxLayout()
        row.addWidget(btn("New batch", self.new_batch))
        row.addWidget(btn("Open batch", self.pick_batch))
        v.addLayout(row)
        v.addSpacing(10)
        v.addWidget(label("Bring pictures in", "h"))
        self.catch = btn("Catch copied pictures", self.toggle_catch, "While this is on, every picture you copy in any program lands here", "catch")
        self.catch.setCheckable(True)
        v.addWidget(self.catch)
        self.catch_note = label("Turn on, then right-click any picture online and choose Copy image.", "dim")
        v.addWidget(self.catch_note)
        v.addWidget(btn("Add files or a zip", self.pick_files, "You can also drag files, folders and zips onto the window"))
        self.folder_btn = btn("Watch a folder", self.toggle_folder, "Anything new saved in that folder comes in by itself")
        self.folder_btn.setCheckable(True)
        v.addWidget(self.folder_btn)
        v.addWidget(btn("Paste a link", self.ask_link, "A direct picture link, or an Are.na channel to bring in whole"))
        v.addSpacing(10)
        v.addWidget(label("Cut them out", "h"))
        self.how, self.split, self.vec = choice(HOWS, "how"), choice(SPLITS, "split"), choice(VECS, "vec")
        for c, n in ((self.how, "How to cut"), (self.split, "How to split"), (self.vec, "How to trace")):
            c.setAccessibleName(n)
        self.holes = QtWidgets.QCheckBox("Also clear paper inside letters")
        self.holes.setToolTip("Removes flat paper closed in by the art, like the middle of an O. Leave it off for drawings with white areas.")
        self.holes.setChecked(self.set.value("holes", "false") == "true")
        self.holes.toggled.connect(lambda on: self.set.setValue("holes", "true" if on else "false"))
        v.addWidget(self.how)
        v.addWidget(self.split)
        v.addWidget(self.holes)
        v.addSpacing(10)
        v.addWidget(label("Make vectors", "h"))
        v.addWidget(self.vec)
        v.addStretch()
        v.addWidget(btn("Open contact sheet", self.sheet, "A page showing every cutout you kept, with source links"))
        v.addWidget(btn("Open batch folder", lambda: self.reveal(self.batch.dir)))

        mid = QtWidgets.QWidget()
        m = QtWidgets.QVBoxLayout(mid)
        m.setContentsMargins(14, 12, 8, 10)
        self.status = label("", "dim")
        self.bar = QtWidgets.QProgressBar(textVisible=False)
        self.bar.setFixedHeight(6)
        self.bar.setRange(0, 1)
        self.list = QtWidgets.QListWidget(viewMode=QtWidgets.QListView.IconMode, resizeMode=QtWidgets.QListView.Adjust, movement=QtWidgets.QListView.Static,
                                          selectionMode=QtWidgets.QAbstractItemView.ExtendedSelection, wordWrap=True, uniformItemSizes=True)
        self.list.setIconSize(QtCore.QSize(150, 150))
        self.list.setGridSize(QtCore.QSize(172, 206))
        self.list.setAccessibleName("Cutouts in this batch")
        self.list.currentItemChanged.connect(lambda *_: self.show_current())
        m.addWidget(self.list, 1)
        m.addWidget(self.bar)
        m.addWidget(self.status)
        self.empty = label("Copy, drop or paste pictures to start this batch.", "big")
        self.empty.setAlignment(Qt.AlignCenter)
        QtWidgets.QVBoxLayout(self.list).addWidget(self.empty)

        right = QtWidgets.QWidget()
        r = QtWidgets.QVBoxLayout(right)
        r.setContentsMargins(8, 12, 14, 10)
        tabs, self.tab = QtWidgets.QHBoxLayout(), QtWidgets.QButtonGroup(self)
        for i, t in enumerate(("Cutout", "Vector", "Original")):
            b = btn(t, lambda *_: self.show_current(), name="mat")
            b.setCheckable(True)
            self.tab.addButton(b, i)
            tabs.addWidget(b)
        self.tab.button(0).setChecked(True)
        r.addLayout(tabs)
        self.canvas = Canvas()
        self.canvas.boxed.connect(self.cut_box)
        r.addWidget(self.canvas, 1)
        mats, self.mats = QtWidgets.QHBoxLayout(), QtWidgets.QButtonGroup(self)
        mats.addWidget(label("Behind it", "dim"))
        for i, (t, c) in enumerate(MATS):
            b = btn(t, lambda *_, c=c: self.set_mat(c), "See the edges against %s" % t.lower(), "mat")
            b.setCheckable(True)
            self.mats.addButton(b, i)
            mats.addWidget(b)
        self.mats.button(0).setChecked(True)
        r.addLayout(mats)
        self.info = QtWidgets.QLabel(wordWrap=True, openExternalLinks=True, textInteractionFlags=Qt.TextBrowserInteraction)
        r.addWidget(self.info)
        grid = QtWidgets.QGridLayout()
        self.toss_btn = btn("Toss (X)", self.toss, "Moves it to the _tossed folder. Press again to bring it back.")
        self.box_btn = btn("Cut a box", self.box, "Drag a box on the original to cut just that part")
        self.box_btn.setCheckable(True)
        self.acts = [self.toss_btn, btn("Cut again", self.recut, "Redo this picture with the settings on the left"), self.box_btn,
                     btn("Edit in Photoshop" if photoshop() else "Edit in another program", self.edit, "Save over the same file and the vector is redone when you come back"),
                     btn("Trace again", self.retrace, "Redo the vector for this cutout"), btn("Show file", lambda: self.reveal(self.batch.path(self.current()[1]), True) if self.current()[1] else None)]
        for i, b in enumerate(self.acts):
            grid.addWidget(b, i // 2, i % 2)
        r.addLayout(grid)
        for key, fn in (("X", self.toss), ("Delete", self.toss)):
            QtGui.QShortcut(QtGui.QKeySequence(key), self.list, fn, context=Qt.WidgetShortcut)
        QtGui.QShortcut(QtGui.QKeySequence.Paste, self, self.paste)
        sp = QtWidgets.QSplitter()
        sp.addWidget(mid)
        sp.addWidget(right)
        sp.setSizes([600, 420])
        w = QtWidgets.QWidget()
        h = QtWidgets.QHBoxLayout(w)
        h.setContentsMargins(0, 0, 0, 0)
        h.setSpacing(0)
        h.addWidget(side)
        h.addWidget(sp, 1)
        self.setCentralWidget(w)

    # ---- batches ----
    def open_batch(self, folder):
        self.batch, self.rows = B.Batch(folder), {}
        self.list.clear()
        self.batch_name.setText(self.batch.d["name"])
        for rec in self.batch.d["images"]:
            self.fill(rec)
            if rec["cut"] is None:                      # the program was closed before this one was cut
                self.start_cut(rec)
            for p in rec["pieces"]:
                if p["keep"] and not p["svg"] and not p["fit"]:
                    self.start_trace(rec, p)
        self.show_current()
        self.tell()

    def new_batch(self):
        n, ok = QtWidgets.QInputDialog.getText(self, "New batch", "Name this batch", text=time.strftime("batch %Y-%m-%d"))
        if ok and n.strip():
            self.open_batch(self.home / B.safe_name(n))

    def pick_batch(self):
        d = QtWidgets.QFileDialog.getExistingDirectory(self, "Open a batch", str(self.home))
        if d:
            if not (Path(d) / "batch.json").exists() and any(Path(d).glob("*.png")):
                self.say("That folder wasn't made by this program. Use Add files to bring its pictures in.")
                return
            self.open_batch(d)

    # ---- pictures coming in ----
    def take(self, data, about):
        about = dict(about)
        to = about.pop("batch", self.batch)             # a slow download still lands in the batch it was started from
        title, ext = about.get("title", ""), about.pop("ext", ".png")
        try:
            rec = to.add(data, ext=ext, **about)
        except Exception:
            self.say("Skipped %s: it isn't a picture this program can read." % (title or "one file"))
            return False
        if rec is None:
            self.say("Already in this batch, skipped.")
            return False
        if to is self.batch:
            self.fill(rec)
        self.start_cut(rec, batch=to)
        return True

    def toggle_catch(self):
        on = self.catch.isChecked()
        self.catch.setText("Catching. Copy pictures now" if on else "Catch copied pictures")

    def copied(self):
        if self.catch.isChecked():
            self.from_mime(QtWidgets.QApplication.clipboard().mimeData(), loud=False)

    def paste(self):
        if not self.from_mime(QtWidgets.QApplication.clipboard().mimeData()):
            self.say("There's no picture on the clipboard.")

    def from_mime(self, m, loud=True):
        """A copied picture. Browsers also say where it came from, so keep that."""
        if m is None or not m.hasImage():
            if loud and m is not None and m.hasUrls():
                return self.bring([u.toLocalFile() for u in m.urls() if u.isLocalFile()])
            if loud and m is not None and m.hasText() and m.text().strip().startswith("http"):
                self.link(m.text().strip())
                return True
            return False
        im = QtGui.QImage(m.imageData())
        if im.isNull():
            return False
        raw = 'application/x-qt-windows-mime;value="HTML Format"'      # Windows keeps the page address only in the raw form
        text = bytes(m.data(raw)).decode("utf-8", "replace") if m.hasFormat(raw) else ""
        about = sources.copied_html(text if "<img" in text else text + m.html())
        ok = self.take(png(im), about)
        if ok and not loud:
            big = max(im.width(), im.height())
            self.toast.say("Caught %d%s" % (len(self.batch.d["images"]), ", but it's small (%d px). Open it bigger if you can" % big if big < SMALL else ""))
        return ok

    def bring(self, paths):
        paths = [p for p in paths if p]
        if not paths:
            return False
        b = self.batch

        def work():
            n = 0
            for data, name in sources.files(paths):
                title, credit = sources.label(name)
                self.more.emit(data, {"title": title, "credit": credit, "ext": Path(name).suffix.lower(), "batch": b})
                n += 1
            if not n:
                raise sources.Refused("No pictures in there.")
        self.fetching.put(work, lambda _: None)
        self.tell()
        return True

    def pick_files(self):
        f, _ = QtWidgets.QFileDialog.getOpenFileNames(self, "Add pictures", "", "Pictures and zips (*.zip %s)" % " ".join("*" + x for x in sources.PICTURES))
        self.bring(f)

    def toggle_folder(self):
        if not self.folder_btn.isChecked():
            self.watch.stop()
            self.folder_btn.setText("Watch a folder")
            return
        d = QtWidgets.QFileDialog.getExistingDirectory(self, "Watch which folder?", self.set.value("watch", str(Path.home() / "Downloads")))
        if not d:
            self.folder_btn.setChecked(False)
            return
        self.set.setValue("watch", d)
        self.watch_folder(d)

    def watch_folder(self, d):
        self.watched, self.sizes = Path(d), {}
        self.seen_files = set(self.new_files(all=True))
        self.folder_btn.setChecked(True)
        self.folder_btn.setText("Watching %s" % self.watched.name)
        self.watch.start()

    def new_files(self, all=False):
        try:
            return [p for p in self.watched.iterdir() if p.suffix.lower() in sources.PICTURES + (".zip",) and (all or p not in self.seen_files)]
        except OSError:
            return []

    def look_in_folder(self):
        ready = []
        for p in self.new_files():
            try:
                s = p.stat().st_size
            except OSError:
                continue
            if s and self.sizes.get(p) == s:            # unchanged since last look, so the download has finished
                self.seen_files.add(p)
                ready.append(str(p))
            self.sizes[p] = s
        self.bring(ready)

    def ask_link(self):
        t, ok = QtWidgets.QInputDialog.getText(self, "Paste a link", "A picture link, or an Are.na channel link")
        if ok and t.strip():
            self.link(t.strip())

    def link(self, url, dropped=False):
        b = self.batch
        if sources.host(url).endswith("are.na") and sources.arena_slug(url):
            def work():
                n = bad = 0
                for x in sources.arena(url):
                    try:
                        self.more.emit(sources.image_at(x["image_url"]), dict(x, batch=b))
                        n += 1
                    except sources.Refused:
                        bad += 1
                    time.sleep(.2)
                return n, bad
            self.say("Bringing in the channel…")
            self.fetching.put(work, lambda r: self.say("Channel done: %d pictures%s." % (r[0], ", %d couldn't be downloaded" % r[1] if r[1] else "")))
        elif sources.by_hand(url) and not dropped:
            self.say("%s doesn't allow programs to collect pictures. Turn on Catch, open the picture there, and copy it." % sources.site(url), True)
        else:
            self.fetching.put(lambda: sources.image_at(url), lambda d: self.take(d, {"image_url": url, "batch": b}))
        self.tell()

    def dragEnterEvent(self, e):
        m = e.mimeData()
        if m.hasUrls() or m.hasImage() or m.hasHtml():
            e.acceptProposedAction()

    def dropEvent(self, e):
        m = e.mimeData()
        files = [u.toLocalFile() for u in m.urls() if u.isLocalFile()]
        if files:
            self.bring(files)
        elif m.hasImage():
            self.from_mime(m)
        else:                                           # a picture dragged out of a browser: one the person has open
            u = sources.copied_html(m.html())["image_url"] or (m.urls()[0].toString() if m.urls() else "")
            if u.startswith("http"):
                self.link(u, dropped=True)
        e.acceptProposedAction()

    # ---- cutting and tracing ----
    def start_cut(self, rec, box=None, batch=None):
        b, how, holes, join = batch or self.batch, self.how.currentData(), self.holes.isChecked(), self.split.currentData()
        start = 0
        if rec["pieces"] or rec.get("last", -1) >= 0:
            start = 1 + max([int(p["file"][-6:-4]) for p in rec["pieces"]] + [rec.get("last", -1)]) if box else b.retire(rec)
        if start > 90:
            start = 90
        name = rec["name"]

        def work():
            a = cutter.load(b.dir / rec["original"])
            if box:
                h, w = a.shape[:2]
                a = a[int(box.y() * h):max(1, int(box.bottom() * h)), int(box.x() * w):max(1, int(box.right() * w))]
            c, done = cutter.cut(a, how, holes, self.subject)
            return b.write_pieces(name, cutter.pieces(c, bool(join), join or .012)[:99 - start], start), done

        def then(r):
            new, rec["cut"] = r
            rec["pieces"] += new
            b.save()
            if b is self.batch:
                self.fill(rec, select=bool(box))
            for p in new:
                self.start_trace(rec, p, batch=b)
        self.cutting.put(work, (then, lambda why: self.cut_failed(rec, b, why)))
        self.tell()

    def cut_failed(self, rec, b, why):
        rec["cut"] = "failed"
        b.save()
        if b is self.batch:
            self.fill(rec)
        self.say("Couldn't cut %s: %s" % (rec["name"], why))

    def start_trace(self, rec, piece, batch=None, force=False):
        b, mode = batch or self.batch, self.vec.currentData()
        if mode == "off" and not force:
            return

        def work():
            f = b.path(piece)
            try:
                a = np.array(Image.open(f).convert("RGBA"))
            except FileNotFoundError:                   # tossed at the very moment it was being opened
                a = np.array(Image.open(b.path(piece)).convert("RGBA"))
            return self.pool.apply_async(vector.trace, (a,)).get(300)

        def then(r):
            svg, about = r
            piece["fit"] = about["fit"]
            if mode == "clean" and about["fit"] != "clean" and not force:
                piece["svg"] = ""
            else:
                f = b.svg_path(piece)
                f.parent.mkdir(parents=True, exist_ok=True)
                f.write_text(svg, encoding="utf-8")
                piece["svg"] = f.name
            b.save()
            if b is self.batch:
                self.refresh(rec, piece)

        def failed(why):
            piece["fit"] = "failed"
            b.save()
        self.tracing.put(work, (then, failed))
        self.tell()

    def finish(self, lane, then, r):
        lane.busy -= 1
        ok, bad = then if isinstance(then, tuple) else (then, self.say)
        try:
            bad(r[1]) if r[1] is not None else ok(r[0])
        finally:
            self.tell()

    # ---- the grid ----
    def fill(self, rec, select=False):
        """Rebuild the tiles for one picture, in place."""
        old = self.rows.pop(rec["n"], [])
        was = self.list.currentItem() in old
        at = self.list.row(old[0]) if old else self.list.count()
        self.list.blockSignals(True)
        for it in old:
            self.list.takeItem(self.list.row(it))
        new = []
        for k, p in enumerate(rec["pieces"] or [None]):
            it = QtWidgets.QListWidgetItem()
            it.setData(Qt.UserRole, (rec, p))
            it.setTextAlignment(Qt.AlignHCenter | Qt.AlignTop)
            self.list.insertItem(at + k, it)
            new.append(it)
            self.paint(it)
        self.rows[rec["n"]] = new
        self.list.blockSignals(False)
        if was or select or self.list.currentItem() is None:
            self.list.setCurrentItem(new[-1] if select else new[0])
        self.show_current()

    def paint(self, it):
        rec, p = it.data(Qt.UserRole)
        tile = QtGui.QPixmap(150, 150)
        tile.fill(self.canvas.mat)
        f = self.batch.path(p) if p else self.batch.dir / rec["original"]
        rd = QtGui.QImageReader(str(f))
        rd.setScaledSize(rd.size().scaled(142, 142, Qt.KeepAspectRatio)) if rd.size().isValid() else None
        im = rd.read()
        q = QtGui.QPainter(tile)
        if p is None or not p["keep"]:
            q.setOpacity(.35)
        if not im.isNull():
            q.drawImage((150 - im.width()) // 2, (150 - im.height()) // 2, im)
        q.end()
        icon = QtGui.QIcon(tile)
        icon.addPixmap(tile, QtGui.QIcon.Selected)      # or Qt tints the picked one blue
        it.setIcon(icon)
        if p is None:
            t = {None: "Waiting to be cut", "failed": "Couldn't cut this"}.get(rec["cut"], "Nothing found to cut")
        elif not p["keep"]:
            t = "Tossed"
        else:
            v = {"clean": "vector", "poster": "vector, poster look", "failed": "no vector"}.get(p["fit"], "") if p["svg"] or p["fit"] == "failed" else "no vector" if p["fit"] else ""
            t = "%d × %d%s\n%s" % (*p["size"], ", small" if max(p["size"]) < 400 else "", v)
        it.setText(t)

    def refresh(self, rec, piece):
        for it in self.rows.get(rec["n"], []):
            if it.data(Qt.UserRole)[1] is piece:
                self.paint(it)
                if it is self.list.currentItem():
                    self.show_current()

    def current(self):
        it = self.list.currentItem()
        return it.data(Qt.UserRole) if it else (None, None)

    def set_mat(self, c):
        self.canvas.mat = QtGui.QColor(c)
        self.canvas.update()
        for its in self.rows.values():
            for it in its:
                self.paint(it)

    def show_current(self):
        rec, p = self.current()
        self.empty.setVisible(self.list.count() == 0)
        for b in self.acts:
            b.setEnabled(p is not None)
        self.acts[1].setEnabled(bool(rec and rec["cut"]))
        self.box_btn.setEnabled(bool(rec and rec["cut"]))
        if self.box_btn.isChecked() and self.tab.checkedId() != 2:
            self.box_btn.setChecked(False)
        self.canvas.box_mode(self.box_btn.isChecked() and rec is not None)
        if rec is None:
            self.canvas.show_picture()
            self.info.setText("")
            return
        view = self.tab.checkedId() if p else 2
        note = ""
        if view == 1 and p["svg"] and self.batch.svg_path(p).exists():
            self.canvas.show_picture(svg=QtSvg.QSvgRenderer(str(self.batch.svg_path(p))))
            if p["fit"] == "poster":
                note = "This has soft shading, so the vector looks like a screenprint. The PNG is truer."
        elif view == 1:
            self.canvas.show_picture()
            note = "No vector for this one yet. Trace again makes one."
        else:
            self.canvas.show_picture(QtGui.QPixmap(str(self.batch.path(p) if view == 0 else self.batch.dir / rec["original"])))
        if p:
            self.toss_btn.setText("Toss (X)" if p["keep"] else "Bring back (X)")
        e = lambda s: s.replace("&", "&amp;").replace("<", "&lt;").replace('"', "&quot;")
        link = rec["page_url"] or rec["image_url"]
        src = '<a style="color:#ffd23a" href="%s">%s</a>' % (e(link), e(sources.site(link))) if link.startswith("http") else "No source link"
        bits = [e(rec["title"]), e(rec.get("credit") or ""), src, "Original %d × %d" % tuple(rec["size"]), note]
        self.info.setText("<br>".join(b for b in bits if b))

    # ---- what the buttons do ----
    def chosen(self):
        return [i.data(Qt.UserRole) for i in self.list.selectedItems()] or [self.current()]

    def toss(self):
        todo = [(r, p) for r, p in self.chosen() if p]
        if not todo:
            return
        keep = not any(p["keep"] for _, p in todo)
        for r, p in todo:
            try:
                self.batch.set_keep(p, keep)
            except OSError:
                self.say("%s is open in another program. Close it there first." % p["file"])
            self.refresh(r, p)
        self.batch.save()
        it, n = self.list.currentItem(), len(todo)
        if not keep and n == 1 and self.list.row(it) + 1 < self.list.count():
            self.list.setCurrentRow(self.list.row(it) + 1)
        self.tell()

    def recut(self):
        for n in dict.fromkeys(r["n"] for r, _ in self.chosen() if r and r["cut"]):
            rec = next(r for r in self.batch.d["images"] if r["n"] == n)
            rec["cut"] = None
            self.start_cut(rec)
            self.fill(rec)

    def box(self):
        if self.box_btn.isChecked():
            self.tab.button(2).setChecked(True)
            self.say("Drag a box around the part you want.")
        self.show_current()

    def cut_box(self, r):
        rec, _ = self.current()
        if rec:
            self.start_cut(rec, box=r)

    def retrace(self):
        for r, p in self.chosen():
            if p:
                self.start_trace(r, p, force=True)

    def edit(self):
        _, p = self.current()
        if p:
            f, ps = str(self.batch.path(p)), photoshop()
            if ps:
                QtCore.QProcess.startDetached(ps, [f])
            else:
                QtGui.QDesktopServices.openUrl(QtCore.QUrl.fromLocalFile(f))

    def look_for_edits(self):
        """Coming back from Photoshop: anything saved over gets a fresh thumbnail and a fresh vector."""
        for rec in self.batch.d["images"] if self.batch else []:
            for p in rec["pieces"]:
                f = self.batch.path(p)
                try:
                    t = f.stat().st_mtime
                    if abs(t - p["stamp"]) < .01:
                        continue
                    a = np.array(Image.open(f).convert("RGBA"))
                except (OSError, SyntaxError):
                    continue
                p.update(stamp=t, size=[a.shape[1], a.shape[0]], palette=cutter.palette(a), edited=True)
                self.refresh(rec, p)
                if p["svg"]:
                    self.start_trace(rec, p, force=True)
                self.batch.save()

    def sheet(self):
        if not self.batch.d["images"]:
            self.say("Nothing in this batch yet.")
            return
        QtGui.QDesktopServices.openUrl(QtCore.QUrl.fromLocalFile(str(self.batch.contact_sheet())))

    def reveal(self, path, pick=False):
        path = Path(path)
        if pick and sys.platform == "win32":
            QtCore.QProcess.startDetached("explorer", ["/select,", str(path)])
        else:
            (path if not pick else path.parent).mkdir(parents=True, exist_ok=True)
            QtGui.QDesktopServices.openUrl(QtCore.QUrl.fromLocalFile(str(path if not pick else path.parent)))

    def say(self, text, box=False):
        self.said, self.said_at = text, time.time()
        if box:
            QtWidgets.QMessageBox.information(self, NAME, text)
        self.tell()

    def tell(self):
        ps = [p for r in self.batch.d["images"] for p in r["pieces"]] if self.batch else []
        kept, c, t, f = sum(p["keep"] for p in ps), self.cutting.busy, self.tracing.busy, self.fetching.busy
        bits = ["%d kept" % kept, "%d tossed" % (len(ps) - kept)] + (["%d to cut" % c] if c else []) + (["%d to trace" % t] if t else []) + (["bringing pictures in"] if f else [])
        if time.time() - getattr(self, "said_at", 0) < 8:
            bits = [self.said] + bits
        self.status.setText("  ·  ".join(bits))
        self.bar.setRange(0, 0 if c + t + f else 1)
        self.setWindowTitle("(%d) %s" % (c + t, NAME) if c + t else NAME)
        self.empty.setVisible(self.list.count() == 0)

    def closeEvent(self, e):
        if self.batch.d["images"]:
            self.batch.save()
            self.batch.contact_sheet()
        self.pool.terminate()
        e.accept()


def check(src, out):
    """Prove a build works without a window: cut and trace a folder, print one line each."""
    b, s, bad = B.Batch(out), cutter.Subject(), 0
    pool = multiprocessing.get_context("spawn").Pool(2, calm)
    for data, name in sources.files([src]):
        title, credit = sources.label(name)
        t = time.time()
        rec = b.add(data, title=title, credit=credit, ext=Path(name).suffix.lower())
        if rec is None:
            continue
        c, rec["cut"] = cutter.cut(cutter.load(data), "auto", subject=s)
        rec["pieces"] = b.write_pieces(rec["name"], cutter.pieces(c))
        for p in rec["pieces"]:
            svg, about = pool.apply_async(vector.trace, (np.array(Image.open(b.path(p))),)).get(120)
            f = b.svg_path(p)
            f.parent.mkdir(exist_ok=True)
            f.write_text(svg, encoding="utf-8")
            p.update(svg=f.name, fit=about["fit"])
            bad += not QtSvg.QSvgRenderer(str(f)).isValid()
        bad += not rec["pieces"]
        print("%-40s %-20s %2d pieces  %.1fs" % (rec["name"][:40], rec["cut"], len(rec["pieces"]), time.time() - t), flush=True)
    b.save()
    b.contact_sheet()
    pool.terminate()
    print("CHECK", "FAILED %d" % bad if bad or not b.d["images"] else "PASSED", len(b.d["images"]), "pictures")
    return 1 if bad or not b.d["images"] else 0


def main():
    multiprocessing.freeze_support()
    if sys.stdout is None:                              # a windowed .exe has no console
        log = open(os.path.join(os.environ.get("TEMP", "."), "cutout-batcher.log"), "w", encoding="utf-8", buffering=1)
        sys.stdout = sys.stderr = log
    app = QtWidgets.QApplication(sys.argv)
    app.setApplicationName(NAME)
    if "--check" in sys.argv:
        i = sys.argv.index("--check")
        return check(sys.argv[i + 1], sys.argv[i + 2])
    app.setStyle("Fusion")
    app.setStyleSheet(CSS)
    w = Window()
    w.show()
    if "--shot" in sys.argv:                            # open, photograph the window, close: used to test a build
        f = sys.argv[sys.argv.index("--shot") + 1]
        QtCore.QTimer.singleShot(2500, lambda: (w.grab().save(f), w.close(), app.quit()))
    code = app.exec()
    sys.stdout.flush()
    os._exit(code)                                      # don't wait for a cut in progress: reopening the batch picks it up again


if __name__ == "__main__":
    sys.exit(main())
