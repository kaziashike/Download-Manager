# Multi-Connection Download Manager for Chrome

A professional Chrome extension that enhances download speeds by using multiple simultaneous connections to download files, similar to Internet Download Manager (IDM) or Free Download Manager (FDM).

## 🌟 Features

- **Multi-connection downloads** for faster speeds
- **Automatic interception** of browser downloads
- **Right-click context menu** integration
- **Automatic detection** of download links on web pages
- **Configurable number** of connections per download
- **Configurable chunk size**
- **Customizable download path**
- **Modern, responsive UI** with real-time progress tracking
- **Professional codebase** following best practices

## 🚀 Installation

1. Clone or download this repository to your local machine
2. Open Google Chrome and navigate to `chrome://extensions`
3. Enable "Developer mode" by toggling the switch in the top right corner
4. Click "Load unpacked" and select the directory containing this extension

## 📖 Usage

The extension works automatically in the background:

1. When you click on a download link, the extension will automatically intercept it
2. The download will be processed using multiple connections for faster speeds
3. Right-click on any link and select "Download with Multi-Connection Manager" to manually trigger a download
4. The extension will automatically detect and highlight potential download links on web pages

You can also manually manage downloads:
1. Click the extension icon in the Chrome toolbar to open the download manager
2. Click "Add Download" to enter a URL for a file you want to download
3. Optionally specify a filename for the download
4. Click "Start Download" to begin the download process
5. Monitor download progress in the popup window

## ⚙️ Configuration

You can configure the download manager by clicking on the extension icon and selecting "Options" or by navigating to `chrome://extensions` and clicking the "Details" button for this extension, then clicking "Extension options".

### Available Settings:
- **Maximum Connections per Download**: Number of simultaneous connections to use for each download (1-16)
- **Chunk Size**: Size of each download chunk in KB (32-8192)
- **Download Path**: Custom folder path relative to your default download directory (e.g., "My Downloads" or "Folder/Subfolder")

## 🧠 How It Works

The extension uses HTTP range requests to download different parts of a file simultaneously. This technique can significantly improve download speeds, especially for large files, by utilizing more of your available bandwidth.

### Download Process:
1. The extension first checks if the target server supports range requests
2. If supported, it divides the file into chunks based on your settings
3. Multiple connections download different chunks simultaneously
4. After all chunks are downloaded, they are reassembled into a single file
5. The completed file is saved to your specified download location

If the server does not support range requests, the extension falls back to a standard download.

## 🛡️ Automatic Download Interception

The extension automatically intercepts all browser downloads and processes them with its multi-connection engine. This means:
- All downloads are automatically handled by the extension
- No need to manually trigger the extension for each download
- Consistent download speeds across all file types
- Complete replacement of the browser's integrated download manager

## 🖱️ Context Menu Integration

Right-click on any link and select "Download with Multi-Connection Manager" to download that link using the extension's multi-connection technology.

## 🔍 Link Detection

The extension automatically detects potential download links on web pages and highlights them with a green dashed border. This makes it easy to identify which links will benefit from multi-connection downloading.

## 📁 Custom Download Path

You can specify a custom download path in the extension settings. The path is relative to your browser's default download directory. For example:
- "My Downloads" saves files to a "My Downloads" folder inside your default download directory
- "Games/Installers" saves files to a "Games/Installers" subfolder

## ⚠️ Limitations

- Only works with servers that support HTTP range requests for multi-connection downloads
- May not improve speeds for small files or on very fast connections
- Uses more system resources than standard downloads due to multiple connections
- Some servers may limit or block multiple simultaneous connections
- Download path customization is relative to the default download directory

## 🛠️ Troubleshooting

If downloads are failing or not using multiple connections:
1. Check that the target server supports range requests
2. Try reducing the number of connections in the settings
3. Make sure you have sufficient disk space for the download
4. Check your network connection

## 🧑‍💻 Development

To modify this extension:

1. Edit the files as needed
2. Reload the extension in Chrome by clicking the refresh icon on the extension card in `chrome://extensions`
3. Test your changes

### Main Files:
- `manifest.json`: Extension configuration
- `background.js`: Core download logic and download interception
- `content.js`: Link detection on web pages
- `popup.html/js`: User interface for managing downloads
- `options.html/js`: Settings interface

### Code Quality:
- Professional, well-documented code following best practices
- Modular architecture with clear separation of concerns
- Comprehensive error handling
- Modern ES6+ JavaScript features
- Responsive UI design

## 📄 License

This project is open source and available under the MIT License.