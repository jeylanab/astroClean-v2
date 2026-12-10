const PUBLIC_KEY  = 'L_HUUCitUHX9S_4CF';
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

const yesNo = (flag, extra) => (flag ? (extra ? `Yes - ${extra}` : 'Yes') : 'No');

export const sendLeadEmail = async (data, price2Monthly, priceMonthly) => {
  const lines = [
    'NEW LEAD - ASTRO CLEAN (not booked yet)',
    '',
    `Name          : ${data.firstName}`,
    `Phone         : ${data.phone}`,
    '',
    `Property      : ${data.propertyType}`,
    `Bedrooms      : ${data.bedrooms}`,
  ];

  if (data.propertyType !== 'flat' && data.bedrooms !== '6+') {
    lines.push(
      `Extension     : ${yesNo(data.hasExtension, data.extensionTypes.join(', '))}`,
      `Skylantern    : ${yesNo(data.hasSkylantern, data.skylanternCount)}`,
      `Conservatory  : ${yesNo(data.hasConservatory, data.conservatoryPanels)}`,
      `Velux         : ${yesNo(data.hasVelux, data.veluxCount)}`,
      `Bifold        : ${yesNo(data.hasBifold, data.bifoldCount)}`,
      `Rear access   : ${yesNo(data.rearAccess)}`,
    );
  }

  lines.push(
    '',
    price2Monthly === null
      ? 'Quote         : To be confirmed (6+ bedrooms)'
      : `Quote         : £${priceMonthly} monthly / £${price2Monthly} 2-monthly`,
  );

  const message = lines.join('\n');
  if (message === lastSent) return; // going back and forward won't resend

  try {
    await loadEmailJs();
    await window.emailjs.send(SERVICE_ID, TEMPLATE_ID, {
      to_name: 'Astro Clean',
      from_name: data.firstName,
      is_lead: true,
      message,
    });
    lastSent = message;
  } catch (err) {
    console.error('Lead email error:', err); // never block the customer
  }
};