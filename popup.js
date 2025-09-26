/**
 * Popup script for Multi-Connection Download Manager
 * Handles UI interactions and communication with the background script
 */

document.addEventListener('DOMContentLoaded', function() {
  // DOM Elements
  const addDownloadBtn = document.getElementById('addDownloadBtn');
  const downloadForm = document.getElementById('downloadForm');
  const downloadUrl = document.getElementById('downloadUrl');
  const downloadFilename = document.getElementById('downloadFilename');
  const cancelFormBtn = document.getElementById('cancelFormBtn');
  const submitFormBtn = document.getElementById('submitFormBtn');
  const downloadsList = document.getElementById('downloadsList');
  const emptyState = document.getElementById('emptyState');
  const submitSpinner = document.getElementById('submitSpinner');

  // State
  let refreshInterval = null;

  // Event Listeners
  addDownloadBtn.addEventListener('click', toggleDownloadForm);
  cancelFormBtn.addEventListener('click', hideDownloadForm);
  submitFormBtn.addEventListener('click', startDownload);

  // Functions
  function toggleDownloadForm() {
    if (downloadForm.style.display === 'block') {
      hideDownloadForm();
    } else {
      showDownloadForm();
    }
  }

  function showDownloadForm() {
    downloadForm.style.display = 'block';
    downloadUrl.value = '';
    downloadFilename.value = '';
    downloadUrl.focus();
  }

  function hideDownloadForm() {
    downloadForm.style.display = 'none';
  }

  function startDownload() {
    const url = downloadUrl.value.trim();
    const filename = downloadFilename.value.trim() || getDefaultFilename(url);

    if (!url) {
      alert('Please enter a valid URL');
      return;
    }

    // Show loading state
    submitSpinner.classList.remove('hidden');
    submitFormBtn.disabled = true;

    // Send message to background script to start download
    chrome.runtime.sendMessage({
      action: 'startDownload',
      url: url,
      filename: filename
    }, (response) => {
      // Hide loading state
      submitSpinner.classList.add('hidden');
      submitFormBtn.disabled = false;

      if (response && response.success) {
        console.log('Download started with ID:', response.downloadId);
        hideDownloadForm();
        refreshDownloads();
      } else {
        const errorMessage = (response && response.error) ? response.error : 'Unknown error';
        alert('Failed to start download: ' + errorMessage);
      }
    });
  }

  function getDefaultFilename(url) {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const filename = pathname.split('/').pop();
      return filename || 'download';
    } catch (e) {
      return 'download';
    }
  }

  function refreshDownloads() {
    console.log('Popup: Refreshing downloads');
    chrome.runtime.sendMessage({
      action: 'getDownloads'
    }, (response) => {
      console.log('Popup: Received downloads response', response);
      if (response && response.downloads) {
        renderDownloads(response.downloads);
      } else {
        console.warn('Popup: Invalid response for downloads', response);
      }
    });
  }

  function renderDownloads(downloads) {
    console.log('Popup: Rendering downloads', downloads.length);
    
    if (downloads.length === 0) {
      console.log('Popup: Showing empty state');
      emptyState.style.display = 'block';
      downloadsList.innerHTML = '';
      downloadsList.appendChild(emptyState);
      return;
    }

    console.log('Popup: Rendering download items');
    emptyState.style.display = 'none';
    downloadsList.innerHTML = '';

    downloads.forEach(download => {
      const downloadElement = createDownloadElement(download);
      downloadsList.appendChild(downloadElement);
    });
  }

  function createDownloadElement(download) {
    console.log('Popup: Creating element for download', download.id);
    
    const div = document.createElement('div');
    div.className = `download-item status-${download.status}`;
    
    // Format file size
    const fileSize = download.totalSize ? formatFileSize(download.totalSize) : 'Unknown';
    
    div.innerHTML = `
      <div class="download-header">
        <div class="download-filename" title="${download.filename}">${download.filename}</div>
        <div class="download-status status-${download.status}">${download.status}</div>
      </div>
      <div class="download-meta">
        <div>Size: ${fileSize}</div>
        <div>${download.progress}%</div>
      </div>
      <div class="progress-container">
        <div class="progress-label">
          <span>Progress</span>
          <span>${download.progress}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${download.progress}%"></div>
        </div>
      </div>
      <div class="download-actions">
        ${download.status === 'downloading' || download.status === 'starting' ? 
          `<button class="btn btn-danger btn-sm cancel-btn" data-id="${download.id}">Cancel</button>` : ''}
      </div>
    `;
    
    // Add event listener to cancel button if it exists
    const cancelBtn = div.querySelector('.cancel-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const downloadId = e.target.getAttribute('data-id');
        console.log('Popup: Cancelling download', downloadId);
        chrome.runtime.sendMessage({
          action: 'cancelDownload',
          downloadId: downloadId
        }, (response) => {
          console.log('Popup: Cancel response', response);
          if (response && response.success) {
            refreshDownloads();
          }
        });
      });
    }
    
    return div;
  }

  function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Initial load
  console.log('Popup: Initializing');
  refreshDownloads();
  
  // Refresh downloads every 2 seconds but only if we don't already have an interval
  if (!refreshInterval) {
    console.log('Popup: Starting refresh interval');
    refreshInterval = setInterval(refreshDownloads, 2000);
  }
  
  // Clear interval when popup is closed
  window.addEventListener('beforeunload', () => {
    console.log('Popup: Cleaning up');
    if (refreshInterval) {
      clearInterval(refreshInterval);
      refreshInterval = null;
    }
  });
});