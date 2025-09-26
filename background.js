/**
 * Background script for Multi-Connection Download Manager
 * Handles download interception, multi-connection downloads, and file saving
 */

/**
 * Download Manager Class
 * Manages all download operations including interception, multi-connection downloading, and file saving
 */
class DownloadManager {
  /**
   * Initialize the Download Manager
   */
  constructor() {
    this.downloads = new Map();
    this.maxConnectionsPerDownload = 4;
    this.chunkSize = 1024 * 1024; // 1MB
    this.downloadPath = '';
    
    console.log('DownloadManager: Initializing');
    this.loadSettings();
    this.setupEventListeners();
    this.setupContextMenu();
    console.log('DownloadManager: Initialized');
  }

  /**
   * Load user settings from storage
   */
  loadSettings() {
    console.log('DownloadManager: Loading settings');
    chrome.storage.sync.get([
      'maxConnectionsPerDownload',
      'chunkSize',
      'downloadPath'
    ], (result) => {
      this.maxConnectionsPerDownload = result.maxConnectionsPerDownload || 4;
      this.chunkSize = result.chunkSize || 1024 * 1024;
      this.downloadPath = result.downloadPath || '';
      console.log('DownloadManager: Settings loaded', {
        maxConnections: this.maxConnectionsPerDownload,
        chunkSize: this.chunkSize,
        downloadPath: this.downloadPath
      });
    });
  }

  /**
   * Setup event listeners for downloads and settings changes
   */
  setupEventListeners() {
    console.log('DownloadManager: Setting up event listeners');
    
    // Intercept browser downloads
    chrome.downloads.onCreated.addListener((downloadItem) => {
      console.log('DownloadManager: Browser download detected', downloadItem);
      this.handleBrowserDownload(downloadItem);
    });

    // Listen for settings changes
    chrome.storage.onChanged.addListener((changes, namespace) => {
      console.log('DownloadManager: Settings changed', changes, namespace);
      if (namespace === 'sync') {
        this.handleSettingsChange(changes);
      }
    });
  }

  /**
   * Setup context menu - wrapped in a function to handle errors properly
   */
  setupContextMenu() {
    console.log('DownloadManager: Setting up context menu');
    
    // Remove any existing context menu items first
    chrome.contextMenus.removeAll(() => {
      console.log('DownloadManager: Removed existing context menus');
      
      // Create the new context menu item
      chrome.contextMenus.create({
        id: "downloadWithManager",
        title: "Download with Multi-Connection Manager",
        contexts: ["link"]
      }, () => {
        if (chrome.runtime.lastError) {
          console.warn("DownloadManager: Context menu creation failed:", chrome.runtime.lastError);
        } else {
          console.log("DownloadManager: Context menu created successfully");
        }
      });
    });

    // Handle context menu clicks
    chrome.contextMenus.onClicked.addListener((info, tab) => {
      console.log('DownloadManager: Context menu clicked', info);
      if (info.menuItemId === "downloadWithManager") {
        const filename = this.extractFilename(info.linkUrl);
        console.log('DownloadManager: Starting download from context menu', {
          url: info.linkUrl,
          filename: filename
        });
        this.createDownload(info.linkUrl, filename);
      }
    });
  }
  
  /**
   * Handle browser-initiated downloads
   * @param {Object} downloadItem - The download item from Chrome's download API
   */
  handleBrowserDownload(downloadItem) {
    console.log('DownloadManager: Handling browser download', downloadItem);
    
    // Cancel the browser's download
    chrome.downloads.cancel(downloadItem.id, () => {
      if (chrome.runtime.lastError) {
        console.warn("DownloadManager: Error cancelling download:", chrome.runtime.lastError);
      } else {
        console.log("DownloadManager: Browser download cancelled", downloadItem.id);
      }
    });
    
    // Start our own download
    console.log('DownloadManager: Creating custom download', {
      url: downloadItem.url,
      filename: downloadItem.filename
    });
    this.createDownload(downloadItem.url, downloadItem.filename);
  }

  /**
   * Handle settings changes
   * @param {Object} changes - The changes object from Chrome's storage API
   */
  handleSettingsChange(changes) {
    console.log('DownloadManager: Handling settings change', changes);
    
    if (changes.maxConnectionsPerDownload) {
      this.maxConnectionsPerDownload = changes.maxConnectionsPerDownload.newValue;
      console.log('DownloadManager: Max connections updated', this.maxConnectionsPerDownload);
    }
    if (changes.chunkSize) {
      this.chunkSize = changes.chunkSize.newValue;
      console.log('DownloadManager: Chunk size updated', this.chunkSize);
    }
    if (changes.downloadPath) {
      this.downloadPath = changes.downloadPath.newValue;
      console.log('DownloadManager: Download path updated', this.downloadPath);
    }
  }
  
  /**
   * Extract filename from URL
   * @param {string} url - The URL to extract filename from
   * @returns {string} The extracted filename
   */
  extractFilename(url) {
    console.log('DownloadManager: Extracting filename from URL', url);
    
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const filename = pathname.split('/').pop();
      const result = filename || 'download';
      console.log('DownloadManager: Filename extracted', result);
      return result;
    } catch (e) {
      console.warn('DownloadManager: Error extracting filename, using default', e);
      return 'download';
    }
  }

  /**
   * Check if server supports range requests
   * @param {string} url - The URL to check
   * @returns {Promise<Object>} Object with supportsRanges and contentLength properties
   */
  async checkRangeSupport(url) {
    console.log('DownloadManager: Checking range support for', url);
    
    try {
      const response = await fetch(url, {
        method: 'HEAD'
      });
      
      console.log('DownloadManager: HEAD response received', {
        status: response.status,
        headers: [...response.headers.entries()]
      });
      
      const acceptRanges = response.headers.get('Accept-Ranges');
      const contentLength = response.headers.get('Content-Length');
      
      const result = {
        supportsRanges: acceptRanges === 'bytes',
        contentLength: contentLength ? parseInt(contentLength) : null
      };
      
      console.log('DownloadManager: Range support check result', result);
      return result;
    } catch (error) {
      console.error('DownloadManager: Error checking range support', error);
      return {
        supportsRanges: false,
        contentLength: null
      };
    }
  }

  /**
   * Create a download using multi-connection if supported
   * @param {string} url - The URL to download
   * @param {string} filename - The filename to save as
   * @returns {Promise<string>} The download ID
   */
  async createDownload(url, filename) {
    console.log('DownloadManager: Creating download', { url, filename });
    
    // Apply custom download path if set
    if (this.downloadPath) {
      const fileNamePart = filename.includes('/') ? filename.split('/').pop() : filename;
      filename = this.downloadPath + '/' + fileNamePart;
      console.log('DownloadManager: Applied custom download path', filename);
    }
    
    const downloadId = Date.now().toString();
    console.log('DownloadManager: Generated download ID', downloadId);
    
    console.log('DownloadManager: Checking range support');
    const rangeSupport = await this.checkRangeSupport(url);
    console.log('DownloadManager: Range support result', rangeSupport);
    
    const download = {
      id: downloadId,
      url: url,
      filename: filename,
      status: 'starting',
      progress: 0,
      totalSize: rangeSupport.contentLength,
      downloadedSize: 0,
      connections: [],
      supportsRanges: rangeSupport.supportsRanges,
      startTime: new Date()
    };

    console.log('DownloadManager: Adding download to map', download);
    this.downloads.set(downloadId, download);
    
    if (rangeSupport.supportsRanges && rangeSupport.contentLength) {
      console.log('DownloadManager: Starting multi-connection download');
      this.startMultiConnectionDownload(download);
    } else {
      console.log('DownloadManager: Starting regular download (no range support)');
      this.startRegularDownload(download);
    }
    
    return downloadId;
  }

  /**
   * Start a multi-connection download
   * @param {Object} download - The download object
   */
  async startMultiConnectionDownload(download) {
    console.log('DownloadManager: Starting multi-connection download', download);
    
    const { id, url, totalSize } = download;
    const numConnections = this.maxConnectionsPerDownload;
    const chunkSize = Math.ceil(totalSize / numConnections);
    
    console.log('DownloadManager: Multi-connection parameters', {
      id,
      url,
      totalSize,
      numConnections,
      chunkSize
    });
    
    download.status = 'downloading';
    download.connections = [];
    
    try {
      // Create promises for each connection
      const promises = [];
      
      for (let i = 0; i < numConnections; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize - 1, totalSize - 1);
        
        console.log(`DownloadManager: Creating connection ${i}`, { start, end });
        
        const connection = {
          id: i,
          start,
          end,
          downloaded: 0,
          status: 'pending'
        };
        
        download.connections.push(connection);
        
        promises.push(this.downloadChunk(url, start, end, i, id));
      }
      
      console.log('DownloadManager: Waiting for all chunks to complete');
      // Wait for all chunks to complete
      const chunkData = await Promise.all(promises);
      console.log('DownloadManager: All chunks completed', chunkData.length);
      
      // Reassemble and save file
      console.log('DownloadManager: Saving file');
      await this.saveFile(download, chunkData);
      
    } catch (error) {
      console.error('DownloadManager: Multi-connection download failed', error);
      this.handleDownloadError(download, error);
    }
  }

  /**
   * Download a specific chunk
   * @param {string} url - The URL to download from
   * @param {number} start - Start byte
   * @param {number} end - End byte
   * @param {number} chunkId - Chunk identifier
   * @param {string} downloadId - Download identifier
   * @returns {Promise<Object>} Object with chunkId and data
   */
  async downloadChunk(url, start, end, chunkId, downloadId) {
    console.log(`DownloadManager: Downloading chunk ${chunkId}`, { url, start, end, downloadId });
    
    try {
      const response = await fetch(url, {
        headers: {
          Range: `bytes=${start}-${end}`
        }
      });
      
      console.log(`DownloadManager: Chunk ${chunkId} response`, {
        status: response.status,
        statusText: response.statusText,
        headers: [...response.headers.entries()]
      });
      
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
        console.error(`DownloadManager: Chunk ${chunkId} failed`, error);
        throw error;
      }
      
      const arrayBuffer = await response.arrayBuffer();
      console.log(`DownloadManager: Chunk ${chunkId} downloaded`, {
        size: arrayBuffer.byteLength
      });
      
      return {
        chunkId,
        data: arrayBuffer
      };
    } catch (error) {
      console.error(`DownloadManager: Failed to download chunk ${chunkId}`, error);
      throw error;
    }
  }

  /**
   * Save the complete file
   * @param {Object} download - The download object
   * @param {Array} chunkData - Array of chunk data
   */
  async saveFile(download, chunkData) {
    console.log('DownloadManager: Saving file', {
      downloadId: download.id,
      chunks: chunkData.length
    });
    
    try {
      // Sort chunks by ID to ensure correct order
      console.log('DownloadManager: Sorting chunks');
      chunkData.sort((a, b) => a.chunkId - b.chunkId);
      
      // Concatenate all chunks
      console.log('DownloadManager: Calculating total size');
      const totalSize = chunkData.reduce((acc, chunk) => acc + chunk.data.byteLength, 0);
      console.log('DownloadManager: Total size calculated', totalSize);
      
      const combinedBuffer = new Uint8Array(totalSize);
      console.log('DownloadManager: Created combined buffer');
      
      let offset = 0;
      for (const chunk of chunkData) {
        console.log(`DownloadManager: Copying chunk ${chunk.chunkId} to buffer at offset ${offset}`, {
          chunkSize: chunk.data.byteLength
        });
        combinedBuffer.set(new Uint8Array(chunk.data), offset);
        offset += chunk.data.byteLength;
      }
      
      console.log('DownloadManager: All chunks copied to buffer');
      
      // Create and save the file using our own approach
      console.log('DownloadManager: Creating blob');
      const blob = new Blob([combinedBuffer]);
      console.log('DownloadManager: Blob created', {
        size: blob.size
      });
      
      // Create a download link and trigger download
      console.log('DownloadManager: Creating download URL');
      const downloadUrl = URL.createObjectURL(blob);
      console.log('DownloadManager: Download URL created', downloadUrl);
      
      console.log('DownloadManager: Creating download link element');
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = download.filename.split('/').pop(); // Just the filename part
      console.log('DownloadManager: Download link created', {
        href: a.href,
        download: a.download
      });
      
      console.log('DownloadManager: Triggering download');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);
      console.log('DownloadManager: Download triggered');
      
      download.status = 'completed';
      download.progress = 100;
      console.log('DownloadManager: Download completed', download.filename);
      
      // Remove from active downloads
      this.downloads.delete(download.id);
      console.log('DownloadManager: Removed download from active list', download.id);
      
    } catch (error) {
      console.error('DownloadManager: Failed to save file', error);
      this.handleDownloadError(download, error);
    }
  }

  /**
   * Handle download errors
   * @param {Object} download - The download object
   * @param {Error} error - The error object
   */
  handleDownloadError(download, error) {
    console.error('DownloadManager: Handling download error', error);
    download.status = 'error';
    download.error = error.message;
    this.downloads.delete(download.id);
    console.log('DownloadManager: Removed download from active list due to error', download.id);
  }

  /**
   * Fallback for regular download (no range support)
   * @param {Object} download - The download object
   */
  async startRegularDownload(download) {
    console.log('DownloadManager: Starting regular download', download);
    
    try {
      download.status = 'downloading';
      
      console.log('DownloadManager: Fetching file');
      // Direct fetch and save without using Chrome's download API
      const response = await fetch(download.url);
      console.log('DownloadManager: Fetch response', {
        status: response.status,
        statusText: response.statusText
      });
      
      const blob = await response.blob();
      console.log('DownloadManager: Blob created', {
        size: blob.size,
        type: blob.type
      });
      
      // Create a download link and trigger download
      console.log('DownloadManager: Creating download URL');
      const downloadUrl = URL.createObjectURL(blob);
      console.log('DownloadManager: Download URL created', downloadUrl);
      
      console.log('DownloadManager: Creating download link element');
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = download.filename.split('/').pop(); // Just the filename part
      console.log('DownloadManager: Download link created', {
        href: a.href,
        download: a.download
      });
      
      console.log('DownloadManager: Triggering download');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);
      console.log('DownloadManager: Download triggered');
      
      download.status = 'completed';
      download.progress = 100;
      console.log('DownloadManager: Regular download completed', download.filename);
      
      // Remove from active downloads
      this.downloads.delete(download.id);
      console.log('DownloadManager: Removed download from active list', download.id);
    } catch (error) {
      console.error('DownloadManager: Regular download failed', error);
      this.handleDownloadError(download, error);
    }
  }

  /**
   * Get download progress
   * @param {string} downloadId - The download ID
   * @returns {Object} The download object
   */
  getDownloadProgress(downloadId) {
    console.log('DownloadManager: Getting download progress', downloadId);
    return this.downloads.get(downloadId);
  }

  /**
   * Get all downloads
   * @returns {Array} Array of all download objects
   */
  getAllDownloads() {
    const downloadsArray = Array.from(this.downloads.values());
    console.log('DownloadManager: Getting all downloads, count:', downloadsArray.length);
    console.log('DownloadManager: Current downloads:', downloadsArray);
    return downloadsArray;
  }

  /**
   * Cancel a download
   * @param {string} downloadId - The download ID to cancel
   * @returns {boolean} True if cancelled, false if not found
   */
  cancelDownload(downloadId) {
    console.log('DownloadManager: Cancelling download', downloadId);
    const download = this.downloads.get(downloadId);
    if (download) {
      download.status = 'cancelled';
      this.downloads.delete(downloadId);
      console.log('DownloadManager: Download cancelled', downloadId);
      return true;
    }
    console.log('DownloadManager: Download not found for cancellation', downloadId);
    return false;
  }
}

// Initialize the download manager when the background script loads
console.log('DownloadManager: Script loaded, initializing');
const downloadManager = new DownloadManager();

// Listen for messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('DownloadManager: Message received', request);
  
  switch (request.action) {
    case 'startDownload':
      console.log('DownloadManager: Start download requested');
      downloadManager.createDownload(request.url, request.filename)
        .then(downloadId => {
          console.log('DownloadManager: Download started', downloadId);
          sendResponse({ success: true, downloadId });
        })
        .catch(error => {
          console.error('DownloadManager: Failed to start download', error);
          sendResponse({ success: false, error: error.message });
        });
      return true; // Keep message channel open for async response
      
    case 'getDownloads':
      console.log('DownloadManager: Get downloads requested, current download count:', downloadManager.downloads.size);
      const downloads = downloadManager.getAllDownloads();
      console.log('DownloadManager: Sending downloads response', downloads.length);
      sendResponse({
        downloads: downloads
      });
      break;
      
    case 'cancelDownload':
      console.log('DownloadManager: Cancel download requested', request.downloadId);
      const success = downloadManager.cancelDownload(request.downloadId);
      console.log('DownloadManager: Cancel result', success);
      sendResponse({ success });
      break;
      
    default:
      console.warn('DownloadManager: Unknown action', request.action);
      sendResponse({ error: 'Unknown action' });
  }
});

console.log('Multi-Connection Download Manager loaded');