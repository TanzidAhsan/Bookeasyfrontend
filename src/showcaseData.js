const businessTimezone = 'Asia/Dhaka';

const hours = (weekdays, startTime, endTime) => weekdays.map((weekday) => ({
  weekday,
  start_time: startTime,
  end_time: endTime,
}));

export const demoServices = [
  { id: 1, name: 'General Consultation', description: 'A primary care visit for everyday health concerns.', price: 800 },
  { id: 2, name: 'Cardiology Consultation', description: 'A specialist consultation for heart health.', price: 1500 },
  { id: 3, name: 'Dermatology Consultation', description: 'A specialist consultation for skin and hair concerns.', price: 1200 },
  { id: 4, name: 'Follow-up Consultation', description: 'A follow-up visit to review your care plan.', price: 600 },
];

export const demoExtraServices = [
  { id: 1, name: 'Physical Therapy', description: 'One-to-one rehabilitation and movement support.', price: 1500, active: true },
  { id: 2, name: 'Dietitian Support', description: 'Personal nutrition guidance for your health goals.', price: 1000, active: true },
  { id: 3, name: 'Wellness Coaching', description: 'Practical support for building healthier routines.', price: 800, active: true },
];

export const demoSpecialties = ['Cardiologist', 'Dermatologist', 'General Physician'];

export const demoStaff = [
  {
    id: 101,
    name: 'Dr. Aisha Rahman',
    title: 'General Physician',
    bio: 'A sample primary-care profile focused on practical, patient-centred care.',
    qualifications: 'MBBS, FCPS (Medicine)',
    experience_years: 10,
    active: true,
    service_ids: [1, 4],
    chambers: [
      {
        id: 1001,
        name: 'Green Life Medical Centre',
        address: 'Dhanmondi, Dhaka',
        is_primary: true,
        active: true,
        service_ids: [1, 4],
        hours: hours([0, 1, 2, 3, 4, 6], '09:00', '17:00'),
      },
      {
        id: 1002,
        name: 'Uttara Health Clinic',
        address: 'Sector 7, Uttara, Dhaka',
        is_primary: false,
        active: true,
        service_ids: [1],
        hours: hours([0, 2, 4, 6], '10:00', '14:00'),
      },
    ],
  },
  {
    id: 102,
    name: 'Dr. Imran Hossain',
    title: 'Cardiologist',
    bio: 'A sample cardiology profile with a focus on preventive heart health.',
    qualifications: 'MBBS, MD (Cardiology)',
    experience_years: 12,
    active: true,
    service_ids: [2, 4],
    chambers: [
      {
        id: 1003,
        name: 'HeartPoint Clinic',
        address: 'Gulshan, Dhaka',
        is_primary: true,
        active: true,
        service_ids: [2, 4],
        hours: hours([0, 2, 4], '16:00', '20:00'),
      },
    ],
  },
  {
    id: 103,
    name: 'Dr. Naila Ahmed',
    title: 'Dermatologist',
    bio: 'A sample dermatology profile offering care for common skin concerns.',
    qualifications: 'MBBS, DDV',
    experience_years: 7,
    active: true,
    service_ids: [3, 4],
    chambers: [
      {
        id: 1004,
        name: 'Skin & Wellness Clinic',
        address: 'Banani, Dhaka',
        is_primary: true,
        active: true,
        service_ids: [3, 4],
        hours: hours([1, 3, 6], '10:00', '18:00'),
      },
    ],
  },
];

function dateOffset(days) {
  const date = new Date(`${getDemoInfo().today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getDemoDoctorAppointments() {
  return [
    {
      id: 1,
      customer_name: 'Sample patient A',
      service_name: 'General Consultation',
      appointment_date: dateOffset(1),
      serial_number: 4,
      chamber_name: 'Green Life Medical Centre',
      chamber_address: 'Dhanmondi, Dhaka',
      price: 800,
      platform_fee: 10,
      status: 'booked',
    },
    {
      id: 2,
      customer_name: 'Sample patient B',
      service_name: 'Follow-up Consultation',
      appointment_date: dateOffset(3),
      serial_number: 2,
      chamber_name: 'Uttara Health Clinic',
      chamber_address: 'Sector 7, Uttara, Dhaka',
      price: 600,
      platform_fee: 10,
      status: 'booked',
    },
    {
      id: 3,
      customer_name: 'Sample patient C',
      service_name: 'General Consultation',
      appointment_date: dateOffset(-1),
      serial_number: 1,
      chamber_name: 'Green Life Medical Centre',
      chamber_address: 'Dhanmondi, Dhaka',
      price: 800,
      platform_fee: 10,
      status: 'completed',
    },
  ];
}

export function getDemoAdminAppointments() {
  return [
    ...getDemoDoctorAppointments(),
    {
      id: 4,
      customer_name: 'Sample patient D',
      service_name: 'Cardiology Consultation',
      appointment_date: dateOffset(2),
      serial_number: 1,
      staff_name: 'Dr. Imran Hossain',
      chamber_name: 'HeartPoint Clinic',
      chamber_address: 'Gulshan, Dhaka',
      price: 1500,
      platform_fee: 10,
      status: 'booked',
    },
  ].map((appointment) => ({
    ...appointment,
    staff_name: appointment.staff_name || 'Dr. Aisha Rahman',
  }));
}

export const demoDoctorApplications = [
  {
    name: 'Dr. Aisha Rahman',
    title: 'General Physician',
    status: 'approved',
    qualifications: 'MBBS, FCPS (Medicine)',
    experience_years: 10,
    chamber_name: 'Green Life Medical Centre',
  },
  {
    name: 'Dr. Farhan Karim',
    title: 'Pediatrician',
    status: 'pending',
    qualifications: 'MBBS, DCH',
    experience_years: 6,
    chamber_name: "Sample Children's Clinic",
  },
];

export const demoExtraServiceRequests = [
  {
    id: 1,
    customer_name: 'Sample patient E',
    service_name: 'Dietitian Support',
    price: 1000,
    message: 'Sample request for nutrition guidance.',
    status: 'contacted',
  },
  {
    id: 2,
    customer_name: 'Sample patient F',
    service_name: 'Physical Therapy',
    price: 1500,
    message: 'Sample request for a first assessment.',
    status: 'new',
  },
];

export function getDemoInfo() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: businessTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date()).map(({ type, value }) => [type, value]));

  return {
    today: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    timezone: businessTimezone,
    windowDays: 60,
    commissionPerCompleted: 10,
  };
}
