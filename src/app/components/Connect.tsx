import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Calendar, Sparkles, ChevronDown } from 'lucide-react';

const services = [
  { name: 'Color Analysis', duration: '90 min', price: '$350' },
  { name: 'Makeup Consultation', duration: '60 min', price: '$250' },
  { name: 'Style Consultation', duration: '120 min', price: '$450' },
  { name: 'Complete Transformation', duration: '180 min', price: '$750' },
];

const timeSlots = [
  '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM',
];

function getLocalTodayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface ConnectProps {
  selectedService?: string;
}

export function Connect({ selectedService = '' }: ConnectProps) {
  const [activeTab, setActiveTab] = useState<'message' | 'booking'>('booking');
  const [submittedType, setSubmittedType] = useState<'message' | 'booking' | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  // Contact form state
  const [contactData, setContactData] = useState({
    name: '',
    email: '',
    message: '',
  });

  // Booking form state
  const [bookingData, setBookingData] = useState({
    name: '',
    email: '',
    phone: '',
    service: selectedService,
    date: '',
    time: '',
    notes: '',
  });

  const [focusedField, setFocusedField] = useState<string | null>(null);

  useEffect(() => {
    if (selectedService) {
      setActiveTab('booking');
      setBookingData((prev) => ({ ...prev, service: selectedService }));
    }
  }, [selectedService]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const scheduleReset = (clearFn: () => void) => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setSubmittedType(null);
      clearFn();
      resetTimerRef.current = null;
    }, 4000);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedType('message');
    scheduleReset(() => setContactData({ name: '', email: '', message: '' }));
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedType('booking');
    scheduleReset(() =>
      setBookingData({ name: '', email: '', phone: '', service: '', date: '', time: '', notes: '' }),
    );
  };

  const handleContactChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setContactData({
      ...contactData,
      [e.target.name]: e.target.value,
    });
  };

  const handleBookingChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setBookingData({
      ...bookingData,
      [e.target.name]: e.target.value,
    });
  };

  const minDate = getLocalTodayString();

  return (
    <section
      id="connect"
      className="relative min-h-screen flex items-center justify-center py-32 px-4 overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #FFFBF5 0%, #FFF5F0 50%, #FFFBF5 100%)',
      }}
    >
      {/* Decorative elements */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute top-1/4 left-1/4 w-[28rem] h-[28rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255, 107, 107, 0.25) 0%, rgba(255, 107, 107, 0) 70%)',
          }}
          animate={{
            scale: [1, 1.2, 1],
            x: [0, 50, 0],
            y: [0, -30, 0],
          }}
          transition={{ duration: 15, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-[28rem] h-[28rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255, 184, 77, 0.25) 0%, rgba(255, 184, 77, 0) 70%)',
          }}
          animate={{
            scale: [1, 1.3, 1],
            x: [0, -50, 0],
            y: [0, 30, 0],
          }}
          transition={{ duration: 12, repeat: Infinity }}
        />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1 }}
          className="text-center mb-16"
        >
          <div className="text-sm tracking-widest uppercase text-[#FF6B6B] mb-6">
            Let's Connect
          </div>
          <h2
            className="text-6xl md:text-8xl mb-8"
            style={{ fontWeight: 500, letterSpacing: '0.01em' }}
          >
            Begin Your
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B6B] via-[#FF69B4] to-[#FFB84D]">
              Transformation
            </span>
          </h2>
          <p
            className="text-xl text-foreground/75 max-w-2xl mx-auto italic"
            style={{ fontWeight: 300, fontFamily: 'Cormorant Garamond, serif' }}
          >
            Every journey starts with a conversation. Book your session or send me a message.
          </p>
        </motion.div>

        {/* Tab Switcher */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="flex justify-center mb-12"
        >
          <div
            role="tablist"
            aria-label="Contact options"
            className="inline-flex gap-2 p-2 rounded-full bg-white/60 backdrop-blur-sm shadow-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'booking'}
              onClick={() => setActiveTab('booking')}
              className={`px-6 sm:px-8 py-3 rounded-full text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[#FF6B6B] ${
                activeTab === 'booking'
                  ? 'bg-gradient-to-r from-[#FF6B6B] to-[#FF69B4] text-white shadow-lg'
                  : 'text-foreground/70 hover:text-foreground'
              }`}
            >
              <Calendar aria-hidden="true" className="inline-block w-4 h-4 mr-2" />
              Book a Session
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'message'}
              onClick={() => setActiveTab('message')}
              className={`px-6 sm:px-8 py-3 rounded-full text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[#FF6B6B] ${
                activeTab === 'message'
                  ? 'bg-gradient-to-r from-[#FF6B6B] to-[#FF69B4] text-white shadow-lg'
                  : 'text-foreground/70 hover:text-foreground'
              }`}
            >
              <Send aria-hidden="true" className="inline-block w-4 h-4 mr-2" />
              Send Message
            </button>
          </div>
        </motion.div>

        {/* Forms */}
        <AnimatePresence mode="wait">
          {submittedType === null ? (
            <motion.div
              key={activeTab}
              role="tabpanel"
              initial={{ opacity: 0, x: activeTab === 'booking' ? -50 : 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: activeTab === 'booking' ? 50 : -50 }}
              transition={{ duration: 0.3 }}
            >
              {activeTab === 'booking' ? (
                // Booking Form
                <form onSubmit={handleBookingSubmit} className="space-y-6 max-w-3xl mx-auto">
                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Name */}
                    <div className="relative">
                      <label htmlFor="booking-name" className="sr-only">
                        Your Name
                      </label>
                      <input
                        id="booking-name"
                        type="text"
                        name="name"
                        autoComplete="name"
                        required
                        value={bookingData.name}
                        onChange={handleBookingChange}
                        onFocus={() => setFocusedField('booking-name')}
                        onBlur={() => setFocusedField(null)}
                        className="w-full px-6 py-4 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none"
                        placeholder="Your Name"
                      />
                      {focusedField === 'booking-name' && (
                        <motion.div
                          layoutId="booking-focus"
                          className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        />
                      )}
                    </div>

                    {/* Email */}
                    <div className="relative">
                      <label htmlFor="booking-email" className="sr-only">
                        Email Address
                      </label>
                      <input
                        id="booking-email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        value={bookingData.email}
                        onChange={handleBookingChange}
                        onFocus={() => setFocusedField('booking-email')}
                        onBlur={() => setFocusedField(null)}
                        className="w-full px-6 py-4 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none"
                        placeholder="Email Address"
                      />
                      {focusedField === 'booking-email' && (
                        <motion.div
                          layoutId="booking-focus"
                          className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        />
                      )}
                    </div>

                    {/* Phone */}
                    <div className="relative">
                      <label htmlFor="booking-phone" className="sr-only">
                        Phone Number
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        name="phone"
                        autoComplete="tel"
                        required
                        value={bookingData.phone}
                        onChange={handleBookingChange}
                        onFocus={() => setFocusedField('booking-phone')}
                        onBlur={() => setFocusedField(null)}
                        className="w-full px-6 py-4 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none"
                        placeholder="Phone Number"
                      />
                      {focusedField === 'booking-phone' && (
                        <motion.div
                          layoutId="booking-focus"
                          className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        />
                      )}
                    </div>

                    {/* Service */}
                    <div className="relative">
                      <label htmlFor="booking-service" className="sr-only">
                        Select a Service
                      </label>
                      <select
                        id="booking-service"
                        name="service"
                        required
                        value={bookingData.service}
                        onChange={handleBookingChange}
                        onFocus={() => setFocusedField('booking-service')}
                        onBlur={() => setFocusedField(null)}
                        className="w-full px-6 py-4 pr-12 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none appearance-none"
                      >
                        <option value="">Select a Service</option>
                        {services.map((service) => (
                          <option key={service.name} value={service.name}>
                            {service.name} — {service.duration} — {service.price}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="w-5 h-5 text-foreground/50 pointer-events-none absolute right-5 top-1/2 -translate-y-1/2"
                      />
                      {focusedField === 'booking-service' && (
                        <motion.div
                          layoutId="booking-focus"
                          className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        />
                      )}
                    </div>

                    {/* Date */}
                    <div className="relative">
                      <label htmlFor="booking-date" className="sr-only">
                        Preferred Date
                      </label>
                      <input
                        id="booking-date"
                        type="date"
                        name="date"
                        required
                        value={bookingData.date}
                        onChange={handleBookingChange}
                        onFocus={() => setFocusedField('booking-date')}
                        onBlur={() => setFocusedField(null)}
                        min={minDate}
                        className="w-full px-6 py-4 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none"
                      />
                      {focusedField === 'booking-date' && (
                        <motion.div
                          layoutId="booking-focus"
                          className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        />
                      )}
                    </div>

                    {/* Time */}
                    <div className="relative">
                      <label htmlFor="booking-time" className="sr-only">
                        Preferred Time
                      </label>
                      <select
                        id="booking-time"
                        name="time"
                        required
                        value={bookingData.time}
                        onChange={handleBookingChange}
                        onFocus={() => setFocusedField('booking-time')}
                        onBlur={() => setFocusedField(null)}
                        className="w-full px-6 py-4 pr-12 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none appearance-none"
                      >
                        <option value="">Select Time</option>
                        {timeSlots.map((time) => (
                          <option key={time} value={time}>
                            {time}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="w-5 h-5 text-foreground/50 pointer-events-none absolute right-5 top-1/2 -translate-y-1/2"
                      />
                      {focusedField === 'booking-time' && (
                        <motion.div
                          layoutId="booking-focus"
                          className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="relative">
                    <label htmlFor="booking-notes" className="sr-only">
                      Special Requests or Questions
                    </label>
                    <textarea
                      id="booking-notes"
                      name="notes"
                      value={bookingData.notes}
                      onChange={handleBookingChange}
                      onFocus={() => setFocusedField('booking-notes')}
                      onBlur={() => setFocusedField(null)}
                      rows={4}
                      className="w-full px-6 py-4 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none resize-none"
                      placeholder="Any special requests or questions? (Optional)"
                    />
                    {focusedField === 'booking-notes' && (
                      <motion.div
                        layoutId="booking-focus"
                        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      />
                    )}
                  </div>

                  {/* Submit Button */}
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full px-8 py-5 bg-gradient-to-r from-[#FF6B6B] via-[#FF69B4] to-[#FFB84D] text-white rounded-2xl shadow-2xl transition-all duration-300 text-lg tracking-wider uppercase font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6B6B]"
                  >
                    <Sparkles aria-hidden="true" className="inline-block w-5 h-5 mr-3" />
                    Confirm Booking
                  </motion.button>
                </form>
              ) : (
                // Contact Form
                <form onSubmit={handleContactSubmit} className="space-y-6 max-w-2xl mx-auto">
                  {/* Name */}
                  <div className="relative">
                    <label htmlFor="contact-name" className="sr-only">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      name="name"
                      autoComplete="name"
                      required
                      value={contactData.name}
                      onChange={handleContactChange}
                      onFocus={() => setFocusedField('contact-name')}
                      onBlur={() => setFocusedField(null)}
                      className="w-full px-6 py-4 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none"
                      placeholder="Your Name"
                    />
                    {focusedField === 'contact-name' && (
                      <motion.div
                        layoutId="contact-focus"
                        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      />
                    )}
                  </div>

                  {/* Email */}
                  <div className="relative">
                    <label htmlFor="contact-email" className="sr-only">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                      value={contactData.email}
                      onChange={handleContactChange}
                      onFocus={() => setFocusedField('contact-email')}
                      onBlur={() => setFocusedField(null)}
                      className="w-full px-6 py-4 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none"
                      placeholder="Email Address"
                    />
                    {focusedField === 'contact-email' && (
                      <motion.div
                        layoutId="contact-focus"
                        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      />
                    )}
                  </div>

                  {/* Message */}
                  <div className="relative">
                    <label htmlFor="contact-message" className="sr-only">
                      Your Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      required
                      value={contactData.message}
                      onChange={handleContactChange}
                      onFocus={() => setFocusedField('contact-message')}
                      onBlur={() => setFocusedField(null)}
                      rows={6}
                      className="w-full px-6 py-4 bg-white/75 backdrop-blur-sm rounded-2xl border-2 border-transparent focus:border-[#FF6B6B] focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/40 transition-all duration-300 outline-none resize-none"
                      placeholder="Tell me your story..."
                    />
                    {focusedField === 'contact-message' && (
                      <motion.div
                        layoutId="contact-focus"
                        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FF6B6B]/20 to-[#FF69B4]/20 -z-10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      />
                    )}
                  </div>

                  {/* Submit Button */}
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full px-8 py-5 bg-gradient-to-r from-[#FF6B6B] via-[#FF69B4] to-[#FFB84D] text-white rounded-2xl shadow-2xl transition-all duration-300 text-lg tracking-wider uppercase font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6B6B]"
                  >
                    <Send aria-hidden="true" className="inline-block w-5 h-5 mr-3" />
                    Send Message
                  </motion.button>
                </form>
              )}
            </motion.div>
          ) : (
            // Success Message
            <motion.div
              key="success"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="text-center py-20"
            >
              <motion.div
                className="w-24 h-24 mx-auto mb-8 rounded-full bg-gradient-to-br from-[#FF6B6B] to-[#FFB84D] flex items-center justify-center"
                animate={{
                  scale: [1, 1.2, 1],
                  rotate: [0, 360],
                }}
                transition={{ duration: 2 }}
              >
                <Sparkles aria-hidden="true" className="w-12 h-12 text-white" />
              </motion.div>
              <h3 className="text-4xl md:text-5xl mb-6" style={{ fontWeight: 700 }}>
                {submittedType === 'booking' ? 'Booking Received!' : 'Message Received!'}
              </h3>
              <p className="text-xl text-foreground/75" style={{ fontWeight: 300 }}>
                {submittedType === 'booking'
                  ? "I'll confirm your session within 24 hours. Check your email for details."
                  : "I'll be in touch within 24 hours. Excited to connect with you."}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.8, duration: 1 }}
          className="mt-16 text-center text-foreground/65 text-sm"
        >
          <p>
            <a
              href="mailto:hello@wakerobinbeauty.com"
              className="underline decoration-[#FF6B6B]/40 underline-offset-4 hover:text-[#FF6B6B] transition-colors"
            >
              hello@wakerobinbeauty.com
            </a>
          </p>
          <p className="mt-2">Virtual consultations worldwide</p>
        </motion.div>
      </div>
    </section>
  );
}
