import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Bike, Phone, MessageSquare, Lock, User, ShoppingCart } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useStaffAuth } from '../lib/StaffAuthContext';
import { useCart } from '../lib/CartContext';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();
  const { user: staffUser, role: staffRole } = useStaffAuth();
  const { count, openDrawer } = useCart();

  const isCustomer = !!user;
  const hasStaffSession = !!staffUser && (staffRole === 'admin' || staffRole === 'employee');
  const staffLinkTo = hasStaffSession
    ? (staffRole === 'admin' ? '/admin/overview' : '/employee/dashboard')
    : '/admin-login';
  const staffLinkLabel = hasStaffSession ? 'Staff portal' : 'Staff Login';
  const accountLink = isCustomer ? '/account' : '/login';
  const accountTitle = isCustomer ? 'My Account' : 'Sign in';

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Bikes', path: '/bikes' },
    { name: 'Parts', path: '/parts' },
    { name: 'Offers', path: '/offers' },
    { name: 'Finance', path: '/finance' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' }
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#0b0f19]/95 backdrop-blur-md border-b border-[#1f293d]">
      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo / Brand */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="bg-gradient-to-br from-[#0066CC] to-[#004080] p-2.5 rounded-xl shadow-lg shadow-[#0066CC]/20 group-hover:scale-105 transition-transform">
              <Bike className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-lg sm:text-xl font-black tracking-tight text-white uppercase">TVS RAJ</span>
                <span className="bg-[#0066CC] text-white text-[10px] font-bold px-1.5 py-0.5 rounded tracking-widest uppercase">Lahan</span>
              </div>
              <p className="text-[10px] sm:text-xs text-gray-400 font-medium tracking-wider">AUTOMOBILES</p>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {navItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-[#0066CC] text-white shadow-md shadow-[#0066CC]/30 font-semibold'
                      : 'text-gray-300 hover:text-white hover:bg-[#151c2c]'
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* Right Actions: WhatsApp CTA + subtle Staff Login */}
          <div className="hidden md:flex items-center space-x-3">
            <a
              href="https://wa.me/9779819789215"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:flex items-center space-x-2 px-4 py-2 rounded-lg border border-[#0066CC]/40 bg-[#0066CC]/10 text-white text-sm font-medium hover:bg-[#0066CC] transition-all min-h-[40px]"
            >
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span>WhatsApp</span>
            </a>

            {/* Cart Button */}
            <button
              type="button"
              onClick={openDrawer}
              className="relative flex items-center justify-center min-w-[40px] min-h-[40px] p-2 rounded-lg text-gray-300 hover:text-white hover:bg-[#151c2c] border border-[#1f293d] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0066CC]"
              aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
              title={`Cart, ${count} item${count === 1 ? '' : 's'}`}
            >
              <ShoppingCart className="w-5 h-5" />
              {count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#0066CC] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full min-w-[18px] h-[18px] flex items-center justify-center border border-[#0b0f19] select-none">
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </button>

            {/* Customer login / account */}
            {!isCustomer && (
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#0066CC] hover:bg-[#0052A3] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4da3ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0f19]"
              >
                <User className="w-4 h-4 shrink-0" />
                <span>Login</span>
              </Link>
            )}
            {isCustomer && (
              <Link
                to="/account"
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-[#1f293d] hover:border-[#0066CC]/60 text-gray-200 hover:text-white hover:bg-[#151c2c] text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4da3ff]"
              >
                <User className="w-4 h-4 text-gray-300 shrink-0" />
                <span>My account</span>
              </Link>
            )}

            {/* Staff portal / login (never shown to a signed-in customer) */}
            {!isCustomer && (
              <Link
                to={staffLinkTo}
                className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-400 hover:text-gray-200 hover:bg-[#151c2c] border border-[#1f293d]/70 hover:border-[#0066CC]/40 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4da3ff]"
                title="Staff & Admin Portal"
              >
                <Lock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span>{staffLinkLabel}</span>
              </Link>
            )}
          </div>

          {/* Mobile Right Actions: cart + person icon + menu toggle */}
          <div className="flex items-center space-x-2 md:hidden">
            <button
              type="button"
              onClick={openDrawer}
              className="relative p-2.5 rounded-lg bg-[#151c2c] text-gray-300 hover:text-white focus:outline-none border border-[#1f293d] min-w-[44px] min-h-[44px] flex items-center justify-center focus-visible:ring-2 focus-visible:ring-[#0066CC]"
              aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
              title={`Cart, ${count} item${count === 1 ? '' : 's'}`}
            >
              <ShoppingCart className="w-5 h-5" />
              {count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#0066CC] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full min-w-[18px] h-[18px] flex items-center justify-center border border-[#0b0f19] select-none">
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </button>

            <Link
              to={accountLink}
              className="p-2.5 rounded-lg bg-[#151c2c] text-gray-300 hover:text-white focus:outline-none border border-[#1f293d] min-w-[44px] min-h-[44px] flex items-center justify-center focus-visible:ring-2 focus-visible:ring-[#0066CC]"
              aria-label={accountTitle}
              title={accountTitle}
            >
              <User className="w-5 h-5" />
            </Link>

            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2.5 rounded-lg bg-[#151c2c] text-gray-300 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4da3ff] border border-[#1f293d] min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors"
              aria-label="Toggle navigation menu"
            >
              {isOpen ? <X className="w-6 h-6 text-[#0066CC]" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isOpen && (
        <div className="md:hidden bg-[#0b0f19] border-b border-[#1f293d] px-4 pt-2 pb-6 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-3 rounded-lg text-base font-medium transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-[#0066CC] text-white font-semibold'
                    : 'text-gray-300 hover:bg-[#151c2c] hover:text-white'
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
          <div className="pt-4 border-t border-[#1f293d] flex flex-col space-y-2">
            <a
              href="tel:+9779819789215"
              className="flex items-center justify-center space-x-2 px-4 py-3 rounded-lg bg-[#151c2c] text-white text-sm font-medium min-h-[44px]"
            >
              <Phone className="w-4 h-4 text-[#0066CC]" />
              <span>Call (+977 9819789215)</span>
            </a>
            <a
              href="https://wa.me/9779819789215"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center space-x-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium min-h-[44px]"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Chat on WhatsApp (+977 9819789215)</span>
            </a>

            {/* Cart entry in the mobile menu */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                openDrawer();
              }}
              className="flex items-center justify-center space-x-2 px-4 py-3 rounded-lg bg-[#151c2c] text-white text-sm font-medium min-h-[44px] hover:bg-[#1f293d] transition-colors"
              aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
            >
              <ShoppingCart className="w-4 h-4 text-[#0066CC]" />
              <span>Cart ({count > 99 ? '99+' : count})</span>
            </button>

            {/* Customer login / account in the mobile menu */}
            {!isCustomer && (
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#0066CC] hover:bg-[#0052A3] text-white text-sm font-semibold min-h-[44px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4da3ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0f19]"
              >
                <User className="w-4 h-4 shrink-0" />
                <span>Login / Create account</span>
              </Link>
            )}
            {isCustomer && (
              <Link
                to="/account"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#151c2c] hover:bg-[#1f293d] border border-[#1f293d] text-white text-sm font-medium min-h-[44px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4da3ff]"
              >
                <User className="w-4 h-4 text-gray-300 shrink-0" />
                <span>My account</span>
              </Link>
            )}

            {!isCustomer && (
              <Link
                to={staffLinkTo}
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center space-x-1.5 py-2.5 text-xs font-medium text-gray-400 hover:text-gray-200 hover:bg-[#151c2c] rounded-lg border border-[#1f293d] transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4da3ff]"
              >
                <Lock className="w-3.5 h-3.5 text-gray-400" />
                <span>{staffLinkLabel}</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
