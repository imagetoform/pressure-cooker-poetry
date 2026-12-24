# Cutout Batcher (Windows)

Collect pictures while you browse, cut them out in batches, split sheets into single pieces, and trace each piece to an SVG. Everything runs on your own computer. No account, no upload.

## Use it

1. Unzip `CutoutBatcher-Windows.zip` anywhere and open `CutoutBatcher.exe` inside the folder. Windows may warn that it doesn't know the publisher, because the program isn't signed: choose **More info**, then **Run anyway**.
2. Name a batch.
3. Bring pictures in, any of these ways:
   - **Catch copied pictures**: turn it on, then right-click any picture online and choose *Copy image*. Each copy lands in the batch, with its source link when the browser gives one.
   - Drag in files, folders or a zip. A Cosmos board zip works as it is.
   - **Watch a folder**, such as Downloads.
   - **Paste a link** to a picture, or to a public Are.na channel to bring in the whole channel.
4. Look through the results. **X** tosses a cutout, and X again brings it back.
5. If a cut is wrong, change the setting on the left and press **Cut again**, or press **Cut a box** and drag around the part you want.
6. **Edit in Photoshop** opens the PNG. Save over it, come back, and the vector is redone.

## Where things go

`Documents/PCP Library/cutouts/<batch>/`: kept PNGs, `vectors/`, `_originals/`, `_tossed/`, `_contact-sheet.html`, `batch.json`. Nothing is ever deleted. `tools/cutouts/owner_import.py` reads this folder and its contact sheet.

## What the sites allow

- **Pinterest** forbids collecting by automated means, and **Cosmos** sells image downloads as a Premium feature. So the program never crawls either one; you copy or download, and it catches.
- **Are.na** has a public API, limited to 30 reads a minute without an account.
- Every picture starts as `"rights": "not checked"` in `batch.json`. Saving a picture is not permission to publish it.

## Size matters

Site thumbnails are often 236 to 400 pixels wide. Open the picture itself before copying. The program warns you when a copy is under 700 pixels, and marks cutouts under 400 as *small*. Inked art still traces well from small pictures; photos do not.

## Run or build from source

    pip install -r requirements.txt onnx==1.24.0
    python get_model.py
    python app.py
    python test_app.py

The .exe is built and tested on Windows by `.github/workflows/cutout-batcher.yml`.

Cutting model: BiRefNet (MIT). Tracing: vtracer (MIT). Window: Qt for Python (LGPL).
