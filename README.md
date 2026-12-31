<img width="1917" height="946" alt="image" src="https://github.com/user-attachments/assets/e7c82039-8cc9-4d0a-8e75-8c96977d4918" />


# WallPrint 

**Turn any image into a giant wall poster using ordinary A4 paper.**

WallPrint is a free, open-source web application that lets you transform your favourite images into large, printable posters. Upload an image, customize the poster dimensions, preview the result, and download a multi-page PDF ready for printing and assembly.

 **Live Demo:** https://hiinishant.github.io/WallPrint/

---

##  Features

- **Image to Poster:** Turn any image into a large wall poster.
- **Flexible Layouts:** Configure the number of pages across and down, or set target dimensions.
- **A4 Printing:** Split posters into standard A4 sheets.
- **Room Preview:** Preview how your finished poster could look on a wall.
- **Crop & Positioning:** Adjust image fit, crop, zoom, and positioning.
- **Print Settings:** Configure overlap and printer margins.
- **High-Quality PDF:** Export a multi-page PDF while preserving the original image data used for printing.
- **Multiple Formats:** Supports JPG, PNG, WebP, AVIF, and HEIC uploads, subject to browser decoding support.
- **Privacy-Friendly:** Image processing happens directly in your browser; uploaded images are not sent to a WallPrint server.

##  Getting Started

### Use WallPrint

1. Open the [WallPrint website](https://hiinishant.github.io/WallPrint/).
2. Upload an image from your device.
3. Configure your poster dimensions or page grid.
4. Adjust cropping, positioning, and print settings.
5. Preview your poster.
6. Download the generated PDF.
7. Print the pages and assemble your poster.

### Run Locally

**Requirements**
- A modern web browser
- A local development server (recommended)

**Installation**

```bash
# Clone the repository
git clone https://github.com/hiinishant/WallPrint.git

# Navigate to the project directory
cd WallPrint

# Start a local server
npx serve .
```

Open the local URL provided by the server in your browser.

You can also use the Live Server extension in Visual Studio Code.

##  Built With

- HTML5
- CSS3
- JavaScript
- Canvas API
- PDF generation
- libheif for HEIC/HEIF support

##  Project Structure

```text
WallPrint/
├── assets/
├── index.html
├── app.js
├── core.js
├── donate.js
├── libheif.js
├── libheif.LICENSE.txt
├── qrcode.js
├── room.webp
├── test.js
├── README.md
└── LICENSE
```

##  Privacy

WallPrint is designed to process images locally in your browser.

Your selected images stay on your device and are not uploaded to a WallPrint backend. The application uses browser capabilities to process images and generate printable output.

##  Contributing

Contributions, suggestions, and bug reports are welcome!

1. Fork this repository.
2. Create a new branch for your changes.
3. Make your improvements.
4. Submit a pull request with a clear description.

If you find a bug or have an idea for a feature, feel free to open an issue.

##  Support the Project

WallPrint is free and open source. If you find it useful and want to support its development, consider making a voluntary donation through the website.

Every bit of support helps keep the project running and improving.

##  License

WallPrint is licensed under the [MIT License](LICENSE).

You are free to use, modify, and distribute this project under the terms of the license.

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/hiinishant">Nishant</a>
  <br>
  <strong>WallPrint — Make your walls bigger.</strong>
</p>
