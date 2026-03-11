export const calculateHours = (arrival, departure, pause) => {
  try {
    const [arrH, arrM] = arrival.split(':').map(Number);
    const [depH, depM] = departure.split(':').map(Number);
    const totalMinutes = (depH * 60 + depM) - (arrH * 60 + arrM) - pause;
    return Math.max(0, Math.round((totalMinutes / 60) * 100) / 100);
  } catch {
    return 0;
  }
};

export const isSaturday = (dateStr) => {
  const date = new Date(dateStr);
  return date.getDay() === 6;
};

export const getWeekNumber = (dateStr) => {
  const date = new Date(dateStr);
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
};

export const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('fr-FR', { 
    day: '2-digit', 
    month: '2-digit', 
    year: 'numeric' 
  });
};

export const getDayName = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('fr-FR', { weekday: 'long' });
};

export const getCurrentWeekDates = () => {
  const today = new Date();
  const day = today.getDay();
  const diff = today.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(today.setDate(diff));
  
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    dates.push(date.toISOString().split('T')[0]);
  }
  return dates;
};

export const SMIC_HOURLY = 11.65;

export const calculateSalary = (user, hours, saturdayHours, daysWorked) => {
  if (!user.salary_config) return 0;
  
  const config = user.salary_config;
  
  switch (user.salary_type) {
    case 'smic': {
      const regularHours = Math.min(hours - saturdayHours, 35 * 4.33);
      const overtimeHours = Math.max(0, hours - saturdayHours - 35 * 4.33);
      
      const regularPay = regularHours * SMIC_HOURLY;
      const overtimePay = overtimeHours * SMIC_HOURLY * config.overtime_rate;
      const saturdayPay = saturdayHours * SMIC_HOURLY * config.saturday_rate;
      
      return regularPay + overtimePay + saturdayPay;
    }
    
    case 'smic_minus': {
      const totalPay = hours * SMIC_HOURLY;
      return totalPay - config.deduction;
    }
    
    case 'hourly': {
      const totalPay = hours * config.hourly_rate;
      const deduction = daysWorked * config.daily_deduction;
      return totalPay - deduction;
    }
    
    default:
      return 0;
  }
};

export const calculateInvoice = (hours, saturdayHours) => {
  const HOURLY_RATE = 37.72;
  const SATURDAY_RATE = 56.58;
  
  const regularHT = (hours - saturdayHours) * HOURLY_RATE;
  const saturdayHT = saturdayHours * SATURDAY_RATE;
  const totalHT = regularHT + saturdayHT;
  const totalTTC = totalHT * 1.20;
  
  return {
    regularHours: hours - saturdayHours,
    saturdayHours,
    regularHT: regularHT.toFixed(2),
    saturdayHT: saturdayHT.toFixed(2),
    totalHT: totalHT.toFixed(2),
    totalTTC: totalTTC.toFixed(2),
    tva: (totalHT * 0.20).toFixed(2)
  };
};