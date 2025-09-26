// Content script to detect download links

// Function to check if a URL is likely a download link
function isDownloadLink(url, linkText = '') {
  if (!url) return false;
  
  // Common download file extensions
  const downloadExtensions = [
    '.zip', '.rar', '.7z', '.tar', '.gz', '.bz2', '.xz',
    '.exe', '.msi', '.dmg', '.deb', '.rpm',
    '.pdf', '.epub', '.mobi',
    '.mp3', '.wav', '.flac', '.aac',
    '.mp4', '.avi', '.mkv', '.mov', '.wmv', '.flv',
    '.iso', '.img', '.bin'
  ];
  
  // Check if URL has a download extension
  const lowerUrl = url.toLowerCase();
  for (const ext of downloadExtensions) {
    if (lowerUrl.includes(ext)) {
      return true;
    }
  }
  
  // Check if link text suggests a download
  const downloadKeywords = ['download', 'save', 'get', 'install'];
  const lowerText = linkText.toLowerCase();
  for (const keyword of downloadKeywords) {
    if (lowerText.includes(keyword)) {
      return true;
    }
  }
  
  return false;
}

// Add visual indicators to download links
function highlightDownloadLinks() {
  const links = document.querySelectorAll('a[href]');
  
  links.forEach(link => {
    if (isDownloadLink(link.href, link.textContent)) {
      // Add a visual indicator
      link.style.border = '2px dashed #4CAF50';
      link.setAttribute('data-download-link', 'true');
      
      // Add right-click context
      link.addEventListener('contextmenu', (e) => {
        // The context menu will be handled by the background script
      });
    }
  });
}

// Run when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', highlightDownloadLinks);
} else {
  highlightDownloadLinks();
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'highlightLinks') {
    highlightDownloadLinks();
    sendResponse({status: 'done'});
  }
});