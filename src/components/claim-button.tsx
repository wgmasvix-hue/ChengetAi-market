'use client';

import { useState } from 'react';
import type { Business } from '../lib/businesses';
import Submission from './submission';

export default function ClaimButton({ business }: { business: Business }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="button" aria-label={`Is this your business? Claim it: ${business.name}`} onClick={() => setOpen(true)}>Is this your business? Claim it</button>
    {open && <Submission business={business} onClose={() => setOpen(false)}/>}
  </>;
}
