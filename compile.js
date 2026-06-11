const fs = require('fs');
const path = require('path');

try {
  const indexPath = path.join(__dirname, 'index.html');
  const appPath = path.join(__dirname, 'app.js');
  const outputPath = path.join(__dirname, 'holy-cross-quiz.html');

  const index = fs.readFileSync(indexPath, 'utf8');
  const target = '  <!-- Main Logic Scripts -->';
  const idx = index.indexOf(target);
  
  if (idx === -1) {
    throw new Error('Script divider tag "  <!-- Main Logic Scripts -->" not found in index.html');
  }
  
  const indexPart = index.substring(0, idx);
  const app = fs.readFileSync(appPath, 'utf8');
  
  const combined = indexPart + '\r\n  <script>\r\n' + app + '\r\n  </script>\r\n</body>\r\n</html>';
  fs.writeFileSync(outputPath, combined, 'utf8');
  console.log('Successfully compiled holy-cross-quiz.html!');
} catch (err) {
  console.error('Compilation failed:', err.message);
  process.exit(1);
}