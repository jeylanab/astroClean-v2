// Run once from the astroClean-v2 root, AFTER add-lead-step.cjs:  node add-price-blur.cjs
const fs = require('fs');
const path = require('path');

// The digits are fake on purpose: a CSS blur can be removed in dev tools,
// so the real price must not be on the page before the details are entered.
const teaser = `import React from 'react';

const Card = ({ label }) => (
  <div className="bg-green-50 p-5 rounded-3xl border-2 border-green-300">
    <p className="uppercase font-black text-[10px] mb-2 text-green-700">{label}</p>
    <p className="text-4xl font-black text-green-600 blur-md select-none">£88</p>
  </div>
);

const PriceTeaser = () => (
  <div className="relative max-w-sm w-full mb-8" aria-hidden="true">
    <div className="grid grid-cols-2 gap-3">
      <Card label="Monthly" />
      <Card label="2-Monthly" />
    </div>
    <div className="absolute inset-0 flex items-center justify-center">
      <span className="bg-white shadow-lg rounded-full px-4 py-2 text-[10px] font-black uppercase tracking-widest text-green-700">
        🔒 Your price is ready
      </span>
    </div>
  </div>
);

export default PriceTeaser;
`;

const files = ['Bungalow', 'Detached', 'Flat', 'SemiDetached', 'Terraced', 'TownHouse']
  .map((n) => path.join('src', 'components', 'flow', `${n}Flow.jsx`));

// Check every file first, so a mismatch changes nothing
const results = files.map((file) => {
  let code = fs.readFileSync(file, 'utf8');
  const nl = code.includes('\r\n') ? '\r\n' : '\n';
  if (code.includes('PriceTeaser')) throw new Error(`${file}: already patched`);

  const importLine = /import \{ sendLeadEmail \} from '\.\.\/\.\.\/leadEmail';/;
  const subtitleEnd = /view your instant window cleaning quote\.'\}\s*<\/p>/;
  if (!importLine.test(code) || !subtitleEnd.test(code)) {
    throw new Error(`${file}: run add-lead-step.cjs first`);
  }

  code = code
    .replace(importLine, (m) => `${m}${nl}import PriceTeaser from '../PriceTeaser';`)
    .replace(subtitleEnd, (m) => `${m}${nl}          {formData.bedrooms !== '6+' && <PriceTeaser />}`);
  return [file, code];
});

fs.writeFileSync(path.join('src', 'components', 'PriceTeaser.jsx'), teaser);
results.forEach(([file, code]) => fs.writeFileSync(file, code));
console.log('Done: blurred price added to all 6 flows.');
