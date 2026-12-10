import React from 'react';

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
