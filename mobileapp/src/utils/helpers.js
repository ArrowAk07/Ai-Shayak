export const formatDate = date => {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) {
    return '';
  }
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatTime = date => {
  if (!date) return '';
  let d;
  if (typeof date === 'string') {
    const trimmed = date.trim();
    if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
      d = getTimeFromString(trimmed);
    } else {
      d = new Date(trimmed);
    }
  } else {
    d = new Date(date);
  }

  if (!d || Number.isNaN(d.getTime())) {
    return '';
  }

  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDateTime = date => {
  if (!date) return '';
  return `${formatDate(date)} ${formatTime(date)}`;
};

export const getTimeFromString = timeString => {
  // Convert "HH:MM" to Date object for today
  if (!timeString) return null;
  const [hours, minutes] = timeString.split(':');
  const date = new Date();
  date.setHours(parseInt(hours, 10));
  date.setMinutes(parseInt(minutes, 10));
  date.setSeconds(0);
  return date;
};

export const isSameDay = (first, second) => {
  if (!first || !second) {
    return false;
  }
  const a = new Date(first);
  const b = new Date(second);

  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) {
    return false;
  }

  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
};

const DAY_SHORT_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const formatFrequencyLabel = (frequency, daysOfWeek = []) => {
  if (!frequency) {
    return '—';
  }

  switch (frequency) {
    case 'daily':
      return 'Daily';
    case 'weekly': {
      if (!Array.isArray(daysOfWeek) || daysOfWeek.length === 0) {
        return 'Weekly';
      }
      if (daysOfWeek.length === 7) {
        return 'Daily';
      }
      const labels = daysOfWeek
        .sort((a, b) => a - b)
        .map(day => DAY_SHORT_LABELS[day] || day)
        .join(' • ');
      return labels || 'Weekly';
    }
    case 'monthly':
      return 'Monthly';
    case 'as-needed':
      return 'As needed';
    default:
      return frequency.charAt(0).toUpperCase() + frequency.slice(1);
  }
};

export const validateEmail = email => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const validatePassword = password => {
  // At least 6 characters
  return password && password.length >= 6;
};

export const truncateText = (text, maxLength = 50) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
};
