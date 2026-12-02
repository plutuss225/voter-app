'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  HelpCircle,
  Phone,
  MessageSquare,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileQuestion,
  Headphones,
  CheckCircle2,
  Send,
} from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import { useLanguage } from '@/components/LanguageProvider'

interface FAQItem {
  question: string
  answer: string
}

const FAQS: FAQItem[] = [
  {
    question: 'How do I update a voter status during door-to-door visits?',
    answer:
      'Open the voter profile via Search or Today’s Plan. Use the fixed status bar at the bottom to pick their sentiment: Green (Loyal), Red (Opposition), Yellow (Neutral), White (Other), or star mark important priority voters.',
  },
  {
    question: 'How are family members linked together?',
    answer:
      'Voters sharing the same House Number, Ward, and Address are automatically mapped under the "His Family" tab on the voter details page.',
  },
  {
    question: 'Does the application work in low network connectivity?',
    answer:
      'Yes! Marked statuses and notes are saved locally to your device and sync immediately when network is restored.',
  },
  {
    question: 'What if a voter has moved out or deceased?',
    answer:
      'Tap on the voter, open the status palette, and select "White (Other)" or submit a field report via the issue ticket box below.',
  },
]

export default function HelpPage() {
  const { t } = useLanguage()
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [feedback, setFeedback] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index)
  }

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault()
    if (!feedback.trim()) return
    setSubmitted(true)
    setFeedback('')
    setTimeout(() => setSubmitted(false), 4000)
  }

  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-28 text-[#282521] md:pb-16">
      {/* Mobile Shell Container */}
      <div className="mx-auto max-w-md bg-[#f8f7f5]">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-[#f0ece7] bg-white/95 px-4 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-[#fff0e6] text-[#ea580c]">
              <HelpCircle size={20} />
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight text-[#282521]">{t('Help & Field Support')}</h1>
              <p className="text-[11px] font-medium text-[#8a837c]">{t('Campaign Helpline & Field Guide')}</p>
            </div>
          </div>
        </header>

        <div className="space-y-4 px-3.5 pt-4 sm:px-4">
          {/* Quick Contact Helplines */}
          <section className="rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-xs">
            <h2 className="text-xs font-bold tracking-tight text-[#282521]">{t('Instant Assistance')}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <a
                href="tel:1800112024"
                className="flex flex-col items-center justify-center rounded-xl border border-[#ebe5de] bg-[#fbfaf8] p-3 text-center transition hover:border-[#ea580c] hover:bg-[#fff0e6]"
              >
                <div className="grid size-8 place-items-center rounded-full bg-[#ea580c] text-white">
                  <Phone size={15} />
                </div>
                <span className="mt-1.5 text-xs font-bold text-[#282521]">{t('Ward In-Charge')}</span>
                <span className="text-[10px] font-medium text-[#8a837c]">+91 98765 43210</span>
              </a>

              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noreferrer"
                className="flex flex-col items-center justify-center rounded-xl border border-[#ebe5de] bg-[#fbfaf8] p-3 text-center transition hover:border-emerald-500 hover:bg-[#e8f8ee]"
              >
                <div className="grid size-8 place-items-center rounded-full bg-emerald-600 text-white">
                  <MessageSquare size={15} />
                </div>
                <span className="mt-1.5 text-xs font-bold text-[#282521]">{t('WhatsApp Desk')}</span>
                <span className="text-[10px] font-medium text-[#8a837c]">{t('24/7 War Room')}</span>
              </a>
            </div>
          </section>

          {/* Emergency Escalation */}
          <section className="rounded-2xl border border-[#fed7aa] bg-gradient-to-r from-[#fff7ed] to-[#ffedd5] p-3.5 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[#ea580c] text-white">
                <AlertTriangle size={15} />
              </div>
              <div className="flex-1">
                <h3 className="text-xs font-bold text-[#9a3412]">{t('Need Immediate Field Escalation?')}</h3>
                <p className="mt-0.5 text-[11px] text-[#7c2d12]">
                  {t('For booth issues, security emergencies, or EVM discrepancies, call the central war room hotline.')}
                </p>
                <a
                  href="tel:1800112024"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#ea580c] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#d94e04]"
                >
                  <Phone size={13} />
                  <span>{t('Call Emergency Hotline')}</span>
                </a>
              </div>
            </div>
          </section>

          {/* Frequently Asked Questions */}
          <section className="rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2">
              <FileQuestion size={16} className="text-[#ea580c]" />
              <h2 className="text-xs font-bold tracking-tight text-[#282521]">{t('Canvassing FAQs')}</h2>
            </div>

            <div className="mt-3 divide-y divide-[#f2efeb]">
              {FAQS.map((faq, i) => {
                const isOpen = openFaq === i
                return (
                  <div key={faq.question} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleFaq(i)}
                      className="flex w-full items-center justify-between text-left text-xs font-bold text-[#282521] transition hover:text-[#ea580c]"
                    >
                      <span className="pr-2">{t(faq.question)}</span>
                      {isOpen ? (
                        <ChevronUp size={15} className="shrink-0 text-[#ea580c]" />
                      ) : (
                        <ChevronDown size={15} className="shrink-0 text-[#8a837c]" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-xs leading-relaxed text-[#68625b]">
                        {t(faq.answer)}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {/* Report an Issue / Feedback Form */}
          <section className="rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-xs">
            <h2 className="text-xs font-bold tracking-tight text-[#282521]">{t('Report Field Discrepancy')}</h2>
            <p className="mt-0.5 text-[11px] text-[#8a837c]">{t('Send a report directly to the constituency IT cell')}</p>

            {submitted ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>{t('Report submitted successfully. IT desk has been notified.')}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="mt-3 space-y-2.5">
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder={t('Describe voter discrepancy, address change, or booth issue...')}
                  className="w-full rounded-xl border border-[#e5ded6] bg-[#fbfaf8] p-2.5 text-xs text-[#282521] placeholder-[#a8a199] outline-none transition focus:border-[#ea580c] focus:ring-2 focus:ring-[#ea580c]/15"
                  required
                />
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f27b32] to-[#ea580c] py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105 active:scale-98"
                >
                  <Send size={14} />
                  <span>{t('Submit Field Report')}</span>
                </button>
              </form>
            )}
          </section>
        </div>
      </div>

      {/* 5-item Bottom Navigation Bar */}
      <BottomNav currentTab="help" />
    </main>
  )
}
