function pad(number) {
  return String(number).padStart(2, "0");
}

function minutes(time) {
  const [hours, minutes] = String(time).slice(0, 5).split(":").map(Number);
  return hours * 60 + minutes;
}

function timeFromMinutes(total) {
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}:00`;
}

function dateTime(date, time) {
  const normalizedTime = String(time).length === 5
    ? `${time}:00`
    : time;

  return `${date} ${normalizedTime}`;
}

function overlap(startA, endA, startB, endB) {
  return new Date(startA) < new Date(endB) &&
         new Date(endA) > new Date(startB);
}

function calculateEndDateTime(start, durationMinutes) {
  const date = new Date(String(start).replace(" ", "T"));

  if (Number.isNaN(date.getTime())) {
    throw new Error("Data e horario de inicio invalidos.");
  }

  date.setMinutes(date.getMinutes() + durationMinutes);

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

function normalizeDateTime(value) {
  const text = String(value);

  if (text.length === 16) {
    return `${text}:00`;
  }

  return text.replace("T", " ");
}

module.exports = {
  pad,
  minutes,
  timeFromMinutes,
  dateTime,
  overlap,
  calculateEndDateTime,
  normalizeDateTime
};
