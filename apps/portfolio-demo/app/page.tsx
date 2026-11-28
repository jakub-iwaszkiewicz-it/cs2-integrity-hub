'use client';

import { useState } from 'react';
import { detectInputType } from '../../../lib/engine/input-format';

export default function FoundationProbe() {
  const [sample, setSample] = useState('synthetic-nickname');
  return (
    <main>
      <h1>Portfolio Sandbox - Foundation Probe</h1>
      <p>Static build experiment. Synthetic input only. No live provider access.</p>
      <button type="button" onClick={() => setSample('sample with spaces')}>Change synthetic example</button>
      <p>{detectInputType(sample).type}</p>
    </main>
  );
}
