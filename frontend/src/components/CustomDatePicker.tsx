'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface CustomDatePickerProps {
  value: string; // ISO format YYYY-MM-DD
  onChange: (dateStr: string) => void;
  label?: string;
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
  required?: boolean;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAYS_OF_WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

// Helpers
function parseISODate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return null;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
  return new Date(year, month, day);
}

function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(dateStr: string): string {
  const d = parseISODate(dateStr);
  if (!d) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  label,
  placeholder = 'Select date',
  minDate,
  maxDate,
  required,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialDate = parseISODate(value) || new Date();
  const [currentYear, setCurrentYear] = useState(initialDate.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (value) {
      const parsed = parseISODate(value);
      if (parsed) {
        setCurrentYear(parsed.getFullYear());
        setCurrentMonth(parsed.getMonth());
      }
    }
  }, [value]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const selected = new Date(currentYear, currentMonth, day);
    const iso = formatISODate(selected);
    onChange(iso);
    setIsOpen(false);
  };

  const handleToday = (e: React.MouseEvent) => {
    e.preventDefault();
    const today = new Date();
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    onChange(formatISODate(today));
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    onChange('');
    setIsOpen(false);
  };

  // Calendar Math
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const startDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

  const selectedDateObj = parseISODate(value);
  const todayObj = new Date();
  const isCurrentMonthToday =
    todayObj.getFullYear() === currentYear && todayObj.getMonth() === currentMonth;

  return (
    <div className="relative font-sans" ref={containerRef}>
      {label && (
        <label className="block text-[11px] font-semibold text-secondary mb-1.5 uppercase tracking-wide">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3.5 py-2.5 rounded-xl bg-white border transition-all duration-200 flex items-center justify-between group text-xs ${
          isOpen
            ? 'border-ink ring-2 ring-ink/10 shadow-xs'
            : 'border-hairline hover:border-secondary hover:bg-[#F5F5F7]'
        }`}
      >
        <div className="flex items-center space-x-2.5 text-ink overflow-hidden">
          <CalendarIcon className="w-4 h-4 text-secondary shrink-0 group-hover:text-ink transition-colors" />
          <span
            className={
              value
                ? 'font-medium text-ink'
                : 'text-secondary/70'
            }
          >
            {value ? formatDisplayDate(value) : placeholder}
          </span>
        </div>

        <div className="flex items-center space-x-1">
          {value && (
            <span className="text-[10px] bg-[#F5F5F7] border border-hairline text-secondary px-2 py-0.5 rounded-md font-medium tabular-nums">
              {value}
            </span>
          )}
        </div>
      </button>

      {/* Popover Calendar Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="absolute left-0 top-full mt-2 z-50 w-72 sm:w-80 p-sp-3 bg-white rounded-2xl border border-hairline shadow-2xl backdrop-blur-md"
          >
            {/* Header / Month Navigation */}
            <div className="flex items-center justify-between pb-sp-2 mb-sp-2 border-b border-hairline">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg hover:bg-[#F5F5F7] text-secondary hover:text-ink transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center">
                <span className="font-semibold text-sm text-ink block leading-tight tracking-tight">
                  {MONTH_NAMES[currentMonth]}
                </span>
                <span className="text-[11px] text-secondary block font-medium tabular-nums">
                  {currentYear}
                </span>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg hover:bg-[#F5F5F7] text-secondary hover:text-ink transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Day of week headers */}
            <div className="grid grid-cols-7 gap-1 text-center mb-2 text-[11px] font-semibold text-secondary uppercase tracking-wider">
              {DAYS_OF_WEEK.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 gap-1 text-xs">
              {/* Previous month filler */}
              {Array.from({ length: startDayOfWeek }).map((_, idx) => {
                const dayNum = prevMonthDays - startDayOfWeek + idx + 1;
                return (
                  <div
                    key={`prev-${idx}`}
                    className="h-8 flex items-center justify-center text-hairline pointer-events-none text-[11px] tabular-nums"
                  >
                    {dayNum}
                  </div>
                );
              })}

              {/* Current Month Days */}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const cellDate = new Date(currentYear, currentMonth, day);
                const isoStr = formatISODate(cellDate);

                const isSelected =
                  selectedDateObj &&
                  selectedDateObj.getFullYear() === currentYear &&
                  selectedDateObj.getMonth() === currentMonth &&
                  selectedDateObj.getDate() === day;

                const isToday =
                  isCurrentMonthToday && todayObj.getDate() === day;

                const isDisabledMin = minDate && isoStr < minDate;
                const isDisabledMax = maxDate && isoStr > maxDate;
                const isDisabled = isDisabledMin || isDisabledMax;

                return (
                  <button
                    key={`day-${day}`}
                    type="button"
                    disabled={!!isDisabled}
                    onClick={() => handleSelectDay(day)}
                    className={`h-8 rounded-lg flex items-center justify-center relative font-medium transition-all duration-150 tabular-nums ${
                      isDisabled
                        ? 'text-hairline cursor-not-allowed'
                        : isSelected
                        ? 'bg-ink text-white shadow-xs font-bold scale-105'
                        : isToday
                        ? 'bg-[#F5F5F7] text-ink font-bold border border-hairline'
                        : 'text-ink hover:bg-[#F5F5F7]'
                    }`}
                  >
                    {day}
                    {isToday && !isSelected && (
                      <span className="absolute bottom-1 w-1 h-1 rounded-full bg-ink" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quick Actions Footer */}
            <div className="mt-4 pt-3 border-t border-hairline flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={handleClear}
                className="text-secondary hover:text-ink transition-colors flex items-center space-x-1 py-1 px-2 rounded-lg hover:bg-[#F5F5F7]"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear</span>
              </button>

              <button
                type="button"
                onClick={handleToday}
                className="text-ink hover:text-black font-semibold transition-colors flex items-center space-x-1 py-1 px-2.5 rounded-lg hover:bg-[#F5F5F7]"
              >
                <Clock className="w-3 h-3 text-secondary" />
                <span>Today</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* Unified Interactive Date Range Picker Component */
interface CustomDateRangePickerProps {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  onChange: (start: string, end: string) => void;
  startLabel?: string;
  endLabel?: string;
}

export const CustomDateRangePicker: React.FC<CustomDateRangePickerProps> = ({
  startDate,
  endDate,
  onChange,
  startLabel = 'Start Date',
  endLabel = 'End Date',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectingStep, setSelectingStep] = useState<'start' | 'end'>('start');
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const startObj = parseISODate(startDate);
  const endObj = parseISODate(endDate);

  const initialView = startObj || new Date();
  const [currentYear, setCurrentYear] = useState(initialView.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(initialView.getMonth());

  // Keep view aligned when date values change
  useEffect(() => {
    if (startDate) {
      const parsed = parseISODate(startDate);
      if (parsed) {
        setCurrentYear(parsed.getFullYear());
        setCurrentMonth(parsed.getMonth());
      }
    }
  }, [startDate]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleDayClick = (day: number) => {
    const clickedDate = new Date(currentYear, currentMonth, day);
    const clickedIso = formatISODate(clickedDate);

    if (selectingStep === 'start') {
      onChange(clickedIso, '');
      setSelectingStep('end');
    } else {
      if (startDate && clickedIso < startDate) {
        onChange(clickedIso, '');
        setSelectingStep('end');
      } else {
        onChange(startDate, clickedIso);
        setIsOpen(false);
        setSelectingStep('start');
      }
    }
  };

  // Presets
  const applyPreset = (days: number) => {
    const today = new Date();
    const startIso = formatISODate(today);
    const end = new Date();
    end.setDate(today.getDate() + days - 1);
    const endIso = formatISODate(end);

    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    onChange(startIso, endIso);
    setIsOpen(false);
  };

  const applyWeekendPreset = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const daysUntilFriday = (5 - dayOfWeek + 7) % 7;
    const friday = new Date(today);
    friday.setDate(today.getDate() + (daysUntilFriday === 0 ? 0 : daysUntilFriday));

    const sunday = new Date(friday);
    sunday.setDate(friday.getDate() + 2);

    const startIso = formatISODate(friday);
    const endIso = formatISODate(sunday);

    setCurrentYear(friday.getFullYear());
    setCurrentMonth(friday.getMonth());
    onChange(startIso, endIso);
    setIsOpen(false);
  };

  const calculateDaysCount = (): number => {
    if (!startObj || !endObj) return 0;
    const diffTime = Math.abs(endObj.getTime() - startObj.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const daysCount = calculateDaysCount();

  // Calendar Math
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const startDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();
  const todayObj = new Date();
  const isCurrentMonthToday =
    todayObj.getFullYear() === currentYear && todayObj.getMonth() === currentMonth;

  return (
    <div className="relative font-sans" ref={containerRef}>
      {/* Dual Input Triggers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Start Date Box */}
        <div>
          <label className="block text-[11px] font-semibold text-secondary mb-1.5 uppercase tracking-wide">
            {startLabel}
          </label>
          <button
            type="button"
            onClick={() => {
              setSelectingStep('start');
              setIsOpen(true);
            }}
            className={`w-full px-3.5 py-2.5 rounded-xl bg-white border transition-all duration-200 flex items-center justify-between group text-xs ${
              isOpen && selectingStep === 'start'
                ? 'border-ink ring-2 ring-ink/10 shadow-xs'
                : 'border-hairline hover:border-secondary hover:bg-[#F5F5F7]'
            }`}
          >
            <div className="flex items-center space-x-2.5 text-ink overflow-hidden">
              <CalendarIcon className="w-4 h-4 text-secondary shrink-0 group-hover:text-ink transition-colors" />
              <span
                className={
                  startDate
                    ? 'font-medium text-ink'
                    : 'text-secondary/70'
                }
              >
                {startDate ? formatDisplayDate(startDate) : 'Select start date'}
              </span>
            </div>
            {startDate && (
              <span className="text-[10px] bg-[#F5F5F7] border border-hairline text-secondary px-2 py-0.5 rounded-md font-medium">
                Start
              </span>
            )}
          </button>
        </div>

        {/* End Date Box */}
        <div>
          <label className="block text-[11px] font-semibold text-secondary mb-1.5 uppercase tracking-wide">
            {endLabel}
          </label>
          <button
            type="button"
            onClick={() => {
              setSelectingStep('end');
              setIsOpen(true);
            }}
            className={`w-full px-3.5 py-2.5 rounded-xl bg-white border transition-all duration-200 flex items-center justify-between group text-xs ${
              isOpen && selectingStep === 'end'
                ? 'border-ink ring-2 ring-ink/10 shadow-xs'
                : 'border-hairline hover:border-secondary hover:bg-[#F5F5F7]'
            }`}
          >
            <div className="flex items-center space-x-2.5 text-ink overflow-hidden">
              <CalendarIcon className="w-4 h-4 text-secondary shrink-0 group-hover:text-ink transition-colors" />
              <span
                className={
                  endDate
                    ? 'font-medium text-ink'
                    : 'text-secondary/70'
                }
              >
                {endDate ? formatDisplayDate(endDate) : 'Select end date'}
              </span>
            </div>
            {endDate && (
              <span className="text-[10px] bg-[#F5F5F7] border border-hairline text-secondary px-2 py-0.5 rounded-md font-medium">
                End
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Duration Badge Banner when range is set */}
      {startDate && endDate && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2.5 px-3 py-2 bg-[#F5F5F7] border border-hairline rounded-xl flex items-center justify-between text-xs"
        >
          <div className="flex items-center space-x-2 text-ink font-medium">
            <Sparkles className="w-3.5 h-3.5 text-secondary" />
            <span>
              Trip Duration: <strong className="text-ink tabular-nums">{daysCount} Days</strong>
            </span>
          </div>
          <div className="text-[11px] text-secondary flex items-center space-x-1 tabular-nums">
            <span>{formatDisplayDate(startDate)}</span>
            <ArrowRight className="w-3 h-3 text-secondary" />
            <span>{formatDisplayDate(endDate)}</span>
          </div>
        </motion.div>
      )}

      {/* Interactive Popover Range Calendar */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute left-0 top-full mt-2 z-50 w-full sm:w-96 p-5 bg-white rounded-2xl border border-hairline shadow-2xl backdrop-blur-md"
          >
            {/* Status Guide Header */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-hairline">
              <div className="flex items-center space-x-2 text-xs">
                <span className="text-secondary uppercase text-[10px] font-semibold tracking-wider">
                  Picking:
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold uppercase text-[10px] ${
                    selectingStep === 'start'
                      ? 'bg-ink text-white'
                      : 'bg-accent text-white'
                  }`}
                >
                  {selectingStep === 'start' ? '1. Start Date' : '2. End Date'}
                </span>
              </div>

              {/* Quick Presets Dropdown/Pills */}
              <div className="flex items-center space-x-1 text-[10px]">
                <button
                  type="button"
                  onClick={applyWeekendPreset}
                  className="px-2.5 py-1 bg-[#F5F5F7] hover:bg-white text-secondary hover:text-ink rounded-full border border-hairline font-semibold transition-colors"
                >
                  Weekend
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(7)}
                  className="px-2.5 py-1 bg-[#F5F5F7] hover:bg-white text-secondary hover:text-ink rounded-full border border-hairline font-semibold transition-colors"
                >
                  7 Days
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(14)}
                  className="px-2.5 py-1 bg-[#F5F5F7] hover:bg-white text-secondary hover:text-ink rounded-full border border-hairline font-semibold transition-colors"
                >
                  2 Weeks
                </button>
              </div>
            </div>

            {/* Navigation Header */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-hairline">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg hover:bg-[#F5F5F7] text-secondary hover:text-ink transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center">
                <span className="font-semibold text-base text-ink block leading-tight tracking-tight">
                  {MONTH_NAMES[currentMonth]} {currentYear}
                </span>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg hover:bg-[#F5F5F7] text-secondary hover:text-ink transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-1 text-center mb-2 text-[11px] font-semibold text-secondary uppercase tracking-wider">
              {DAYS_OF_WEEK.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar Grid with Range Highlighting */}
            <div className="grid grid-cols-7 gap-y-1 gap-x-0 text-xs">
              {/* Previous month filler */}
              {Array.from({ length: startDayOfWeek }).map((_, idx) => {
                const dayNum = prevMonthDays - startDayOfWeek + idx + 1;
                return (
                  <div
                    key={`prev-${idx}`}
                    className="h-9 flex items-center justify-center text-hairline pointer-events-none text-[11px] tabular-nums"
                  >
                    {dayNum}
                  </div>
                );
              })}

              {/* Current Month Days */}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const cellDate = new Date(currentYear, currentMonth, day);
                const isoStr = formatISODate(cellDate);

                const isStart = startDate === isoStr;
                const isEnd = endDate === isoStr;
                const isToday =
                  isCurrentMonthToday && todayObj.getDate() === day;

                // Range calculations
                let isInRange = false;
                if (startDate && endDate && isoStr > startDate && isoStr < endDate) {
                  isInRange = true;
                }

                // Hover preview calculation when picking end date
                let isHoveredRange = false;
                if (
                  selectingStep === 'end' &&
                  startDate &&
                  hoverDate &&
                  isoStr > startDate &&
                  isoStr <= hoverDate
                ) {
                  isHoveredRange = true;
                }

                const isRangeBoundary = isStart || isEnd;

                return (
                  <div
                    key={`day-${day}`}
                    className={`h-9 flex items-center justify-center relative ${
                      isInRange || isHoveredRange
                        ? 'bg-[#F5F5F7] text-ink'
                        : ''
                    } ${isStart && endDate ? 'rounded-l-lg bg-[#F5F5F7]' : ''} ${
                      isEnd && startDate ? 'rounded-r-lg bg-[#F5F5F7]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setHoverDate(isoStr)}
                      onMouseLeave={() => setHoverDate(null)}
                      onClick={() => handleDayClick(day)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center relative font-medium transition-all duration-150 tabular-nums ${
                        isStart
                          ? 'bg-ink text-white font-bold shadow-xs scale-105 z-10'
                          : isEnd
                          ? 'bg-ink text-white font-bold shadow-xs scale-105 z-10'
                          : isHoveredRange
                          ? 'bg-[#E5E5E5] text-ink font-semibold'
                          : isInRange
                          ? 'text-ink font-medium hover:bg-[#E5E5E5]'
                          : isToday
                          ? 'bg-[#F5F5F7] text-ink font-bold border border-hairline'
                          : 'text-ink hover:bg-[#F5F5F7]'
                      }`}
                    >
                      {day}
                      {isToday && !isRangeBoundary && (
                        <span className="absolute bottom-1 w-1 h-1 rounded-full bg-ink" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Footer Summary & Reset */}
            <div className="mt-4 pt-3 border-t border-hairline flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={() => {
                  onChange('', '');
                  setSelectingStep('start');
                }}
                className="text-secondary hover:text-ink transition-colors flex items-center space-x-1 py-1 px-2 rounded-lg hover:bg-[#F5F5F7]"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Range</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 bg-ink text-white font-semibold rounded-full shadow-xs hover:bg-black transition-colors"
              >
                Done
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

