const FILE_EXTENSIONS = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

export default function downloadBlob(blob, filename) {
  const safeName = String(filename || 'certificate')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .trim() || 'certificate';
  const extension = FILE_EXTENSIONS[blob.type] || '';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}${extension}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
