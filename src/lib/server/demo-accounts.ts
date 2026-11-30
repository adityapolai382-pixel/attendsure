/** Demo sign-ins shown on the sign-in page when DEMO_MODE is on. All fictional. */
export const DEMO_GUARDIAN_TOKEN = 'demo-guardian-link';

export const DEMO_ACCOUNTS = [
  { email: 'debabrata.jena@mahanadi.example', role: 'teacher', label: 'Teacher, college', who: 'Dr. Debabrata Jena' },
  { email: 'rohan.mishra@mahanadi.example', role: 'student', label: 'Student', who: 'Rohan Mishra' },
  { email: 'minati.behera@kalyanpur.example', role: 'teacher', label: 'Teacher, primary school', who: 'Minati Behera' },
  { email: 'sasmita.rath@mahanadi.example', role: 'admin', label: 'Head of department', who: 'Prof. Sasmita Rath' },
  { email: 'sujata.nayak@khordha-deo.example', role: 'auditor', label: 'District auditor', who: 'Sujata Nayak' },
] as const;
