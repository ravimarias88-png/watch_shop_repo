'use client';
// SaaS pricing & licence request modal for prospective watch-shop buyers.
import React, { useState } from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import { Modal, Field, Input } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';

export const SAAS_PLANS = [
  {
    name: 'Single Shop Starter',
    price: 'LKR 4,900',
    period: '/ month',
    desc: 'Ideal for boutique watch & accessory retailers.',
    features: ['1 POS Cashier Counter', 'Retail & Wholesale Pricing', '80mm Thermal Receipts', 'Basic Stock & Barcode Tags'],
    popular: false
  },
  {
    name: 'Pettah Wholesale Pro',
    price: 'LKR 9,500',
    period: '/ month',
    desc: 'Built for high-volume Pettah & island-wide watch hubs.',
    features: ['Up to 3 Concurrent Cashier Counters', 'Full Debtors & Creditors Ledgers', 'Wholesale Returns & Credit Notes', 'Owner Mobile Live Dashboard', 'Toggleable AI Assistant'],
    popular: true
  },
  {
    name: 'Multi-Branch Enterprise',
    price: 'LKR 18,000',
    period: '/ month',
    desc: 'For multi-showroom chains and watch importers.',
    features: ['Unlimited Cashier Counters', 'Inter-Branch Stock Transfers', 'Custom Branded Warranty Cards', 'Dedicated Cloud Backup & Priority Support'],
    popular: false
  }
];

const LEADS_KEY = 'cw:saas-leads';

export function PricingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [plan, setPlan] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', shop: '', phone: '' });

  const close = () => {
    onClose();
    setTimeout(() => {
      setPlan(null);
      setSubmitted(false);
    }, 200);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2 || form.shop.trim().length < 2 || form.phone.replace(/\D/g, '').length < 9) {
      toast('Please enter your name, shop name and a valid phone number.', 'error');
      return;
    }
    try {
      const leads = JSON.parse(localStorage.getItem(LEADS_KEY) || '[]');
      leads.push({ ...form, plan, at: Date.now() });
      localStorage.setItem(LEADS_KEY, JSON.stringify(leads));
    } catch {
      /* ignore */
    }
    setSubmitted(true);
    toast(`Inquiry registered for ${plan}!`);
  };

  return (
    <Modal open={open} onClose={close} size="4xl" title="Deploy This System for Your Watch & Retail Business" subtitle="Includes cloud setup, barcode label configuration, thermal printer drivers & staff onboarding.">
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SAAS_PLANS.map((p) => (
            <div
              key={p.name}
              className={`rounded-2xl p-5 border flex flex-col justify-between ${p.popular ? 'border-amber-400 bg-amber-50/50 shadow-md' : 'border-slate-200 bg-white'} ${plan === p.name ? 'ring-2 ring-amber-500' : ''}`}
            >
              <div>
                {p.popular && <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-extrabold uppercase mb-2">Most Popular in Pettah</span>}
                <h4 className="text-base font-extrabold text-slate-800">{p.name}</h4>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-black text-slate-900">{p.price}</span>
                  <span className="text-xs text-slate-500">{p.period}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5">{p.desc}</p>
                <ul className="mt-4 space-y-2 text-xs text-slate-700">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => {
                  setPlan(p.name);
                  setSubmitted(false);
                }}
                className={`mt-5 w-full py-2.5 rounded-xl text-xs font-extrabold transition ${
                  p.popular ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white' : 'bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900'
                }`}
              >
                Select {p.name}
              </button>
            </div>
          ))}
        </div>

        {plan && !submitted && (
          <form onSubmit={submit} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <Field label="Your Name">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Imran" />
            </Field>
            <Field label="Shop Name">
              <Input value={form.shop} onChange={(e) => setForm({ ...form, shop: e.target.value })} placeholder="e.g. Kandy Time Center" />
            </Field>
            <Field label="Phone / WhatsApp">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="07X XXX XXXX" />
            </Field>
            <button type="submit" className="py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold">
              Request {plan}
            </button>
          </form>
        )}

        {submitted && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              <strong>License Request Confirmed!</strong> Our Colombo SaaS onboarding team will contact {form.name || 'you'} to set up a custom shop tenant for <strong>{form.shop}</strong>. Meanwhile, click <strong>Enter as Rasheed</strong> on the login screen to test immediately.
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
}

