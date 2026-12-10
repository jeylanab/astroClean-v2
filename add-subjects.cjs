// Run once from the astroClean-v2 root:  node add-subjects.cjs
const fs = require('fs');
const path = require('path');

const targets = [
  [path.join('src', 'leadEmail.js'), 'New LEAD (not booked)'],
  ...['Bungalow', 'Detached', 'Flat', 'SemiDetached', 'Terraced', 'TownHouse']
    .map((n) => [path.join('src', 'components', 'flow', `${n}Flow.jsx`), 'BOOKED']),
];

// Check every file first, so a mismatch changes nothing
const results = targets.map(([file, label]) => {
  const code = fs.readFileSync(file, 'utf8');
  const nl = code.includes('\r\n') ? '\r\n' : '\n';
  if (code.includes('email_subject')) throw new Error(`${file}: already patched`);

  const line = /^([ \t]*)from_name: ([\w.]+),/m;
  if (!line.test(code)) throw new Error(`${file}: from_name line not found`);

  return [file, code.replace(line, (m, indent, name) =>
    `${m}${nl}${indent}email_subject: \`${label} - \${${name}}\`,`)];
});

results.forEach(([file, code]) => fs.writeFileSync(file, code));
console.log('Done: subjects added to 7 files.');
