// Options script for download manager

document.addEventListener('DOMContentLoaded', function() {
  // DOM Elements
  const maxConnectionsInput = document.getElementById('maxConnections');
  const chunkSizeInput = document.getElementById('chunkSize');
  const downloadPathInput = document.getElementById('downloadPath');
  const saveBtn = document.getElementById('saveBtn');
  const statusMessage = document.getElementById('statusMessage');

  // Load saved settings
  loadSettings();

  // Event Listeners
  saveBtn.addEventListener('click', saveSettings);

  // Functions
  function loadSettings() {
    chrome.storage.sync.get([
      'maxConnectionsPerDownload',
      'chunkSize',
      'downloadPath'
    ], (result) => {
      maxConnectionsInput.value = result.maxConnectionsPerDownload || 4;
      chunkSizeInput.value = Math.floor((result.chunkSize || 1024 * 1024) / 1024); // Convert to KB
      downloadPathInput.value = result.downloadPath || '';
    });
  }

  function saveSettings() {
    const settings = {
      maxConnectionsPerDownload: parseInt(maxConnectionsInput.value),
      chunkSize: parseInt(chunkSizeInput.value) * 1024, // Convert from KB to bytes
      downloadPath: downloadPathInput.value.trim()
    };

    chrome.storage.sync.set(settings, () => {
      // Show success message
      statusMessage.textContent = 'Settings saved successfully!';
      statusMessage.className = 'status-message status-success';
      statusMessage.style.display = 'block';

      // Hide message after 3 seconds
      setTimeout(() => {
        statusMessage.style.display = 'none';
      }, 3000);
    });
  }
});