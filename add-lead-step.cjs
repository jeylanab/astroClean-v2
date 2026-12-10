// Run once from the astroClean-v2 root:  node add-lead-step.cjs
// Moves lead capture (name + phone) in front of the price in all 6 flows.
const fs = require('fs');
const path = require('path');

const dir = path.join('src', 'components', 'flow');
const files = ['Bungalow', 'Detached', 'Flat', 'SemiDetached', 'Terraced', 'TownHouse']
  .map((n) => path.join(dir, `${n}Flow.jsx`));

// ── Shared lead email (uses the same EmailJS account as the booking email) ────
const leadEmail = `const PUBLIC_KEY  = 'L_HUUCitUHX9S_4CF';
const SERVICE_ID  = 'service_rpo18jn';
const TEMPLATE_ID = 'template_dvk2clc';

let lastSent = '';

const loadEmailJs = async () => {
  if (window.emailjs) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
  window.emailjs.init(PUBLIC_KEY);
};

const yesNo = (flag, extra) => (flag ? (extra ? \`Yes - \${extra}\` : 'Yes') : 'No');

export const sendLeadEmail = async (data, price2Monthly, priceMonthly) => {
  const lines = [
    'NEW LEAD - ASTRO CLEAN (not booked yet)',
    '',
    \`Name          : \${data.firstName}\`,
    \`Phone         : \${data.phone}\`,
    '',
    \`Property      : \${data.propertyType}\`,
    \`Bedrooms      : \${data.bedrooms}\`,
  ];

  if (data.propertyType !== 'flat' && data.bedrooms !== '6+') {
    lines.push(
      \`Extension     : \${yesNo(data.hasExtension, data.extensionTypes.join(', '))}\`,
      \`Skylantern    : \${yesNo(data.hasSkylantern, data.skylanternCount)}\`,
      \`Conservatory  : \${yesNo(data.hasConservatory, data.conservatoryPanels)}\`,
      \`Velux         : \${yesNo(data.hasVelux, data.veluxCount)}\`,
      \`Bifold        : \${yesNo(data.hasBifold, data.bifoldCount)}\`,
      \`Rear access   : \${yesNo(data.rearAccess)}\`,
    );
  }

  lines.push(
    '',
    price2Monthly === null
      ? 'Quote         : To be confirmed (6+ bedrooms)'
      : \`Quote         : £\${priceMonthly} monthly / £\${price2Monthly} 2-monthly\`,
  );

  const message = lines.join('\\n');
  if (message === lastSent) return; // going back and forward won't resend

  try {
    await loadEmailJs();
    await window.emailjs.send(SERVICE_ID, TEMPLATE_ID, {
      to_name: 'Astro Clean',
      from_name: data.firstName,
      message,
    });
    lastSent = message;
  } catch (err) {
    console.error('Lead email error:', err); // never block the customer
  }
};
`;

const patch = (file) => {
  const original = fs.readFileSync(file, 'utf8');
  const crlf = original.includes('\r\n');
  let code = original.replace(/\r\n/g, '\n');

  if (code.includes('sendLeadEmail')) throw new Error(`${file}: already patched`);

  const flat = file.endsWith('FlatFlow.jsx');
  const LEAD = flat ? 4 : 14;
  const PRICE = LEAD + 1;
  const ADDRESS = LEAD + 2;
  const BRIDGE = flat ? 1.5 : 2.5;
  const FIRST = flat ? 1 : 2;

  const swap = (find, replacement) => {
    const found = code.match(new RegExp(find, 'g')) || [];
    if (found.length !== 1) {
      throw new Error(`${file}: expected 1 match for /${find.source}/, got ${found.length}`);
    }
    code = code.replace(find, replacement);
  };

  swap(/import \{ trackLead, PIXEL_NOSCRIPT_SRC \} from '\.\.\/\.\.\/metaPixel';/,
    (m) => `${m}\nimport { sendLeadEmail } from '../../leadEmail';`);

  swap(/const prev = \(\) => setStep\(s => s - 1\);/,
    () => `const prev = () => setStep(s => (s === ${BRIDGE} ? ${FIRST} : s === ${LEAD} && formData.bedrooms === '6+' ? ${BRIDGE} : s - 1));`);

  // Swap the price step and the contact step
  swap(new RegExp(`step === ${LEAD} && \\(`), () => 'step === __PRICE__ && (');
  swap(new RegExp(`step === ${PRICE} && \\(`), () => `step === ${LEAD} && (`);
  swap(/step === __PRICE__ && \(/, () => `step === ${PRICE} && (`);
  swap(new RegExp(`Step ${LEAD}: Final Price`), () => `Step ${PRICE}: Final Price`);
  swap(new RegExp(`Step ${PRICE}: Contact Details`), () => `Step ${LEAD}: Lead Capture`);

  // 6+ bedroom bridge goes to the contact step
  swap(new RegExp(`setStep\\(${PRICE}\\)`), () => `setStep(${LEAD})`);

  // Heading
  swap(/<h2 className="[^"]*">Your Details\*<\/h2>/, () =>
    `<h2 className="drop-in drop-in-1 text-2xl md:text-3xl font-black uppercase mb-3 leading-tight text-blue">
            {formData.bedrooms === '6+' ? 'Your Details*' : 'Your personalised quote is ready!'}
          </h2>
          <p className="drop-in drop-in-2 text-sm font-bold text-blue/50 mb-8 max-w-sm">
            {formData.bedrooms === '6+'
              ? 'Enter your details below and we will contact you with your price.'
              : 'Enter your details below to view your instant window cleaning quote.'}
          </p>`);

  // Keep typed details if the customer goes back
  swap(/placeholder="Full Name\*"/, (m) => `${m}\n                defaultValue={formData.firstName || ''}`);
  swap(/defaultValue="\+44 "/, () => `defaultValue={formData.phone || '+44 '}`);

  // Send the lead, then show the price
  swap(/onClick=\{\(\) => \{(?=\s*const firstName = document\.getElementById)/,
    () => 'onClick={async () => {');
  swap(/setFormData\(prev => \(\{ \.\.\.prev, firstName, phone \}\)\);\s*next\(\);/, () =>
    `setFormData(prev => ({ ...prev, firstName, phone }));
                  const big = formData.bedrooms === '6+';
                  setSending(true);
                  await sendLeadEmail({ ...formData, firstName, phone }, big ? null : price2Monthly, big ? null : priceMonthly);
                  setSending(false);
                  setStep(big ? ${ADDRESS} : ${PRICE});`);
  swap(/className="drop-in drop-in-5 bg-blue-700/, (m) => `disabled={sending}\n              ${m}`);
  swap(/>Next<\/button>/, () =>
    `>{sending ? 'Please wait…' : formData.bedrooms === '6+' ? 'Next' : 'View My Quote'}</button>`);

  // The forward arrow must not be able to skip the lead step
  swap(/<button onClick=\{next\} className="bg-blue-700[\s\S]*?<\/button>/, (m) =>
    `{step % 1 === 0 && step !== ${LEAD} && step !== ${PRICE} && (\n          ${m}\n          )}`);

  return crlf ? code.replace(/\n/g, '\r\n') : code;
};

// Patch everything in memory first, so a mismatch changes nothing
const results = files.map((f) => [f, patch(f)]);
fs.writeFileSync(path.join('src', 'leadEmail.js'), leadEmail);
results.forEach(([f, code]) => fs.writeFileSync(f, code));
console.log('Done: 6 flows patched, src/leadEmail.js created.');
