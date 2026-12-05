const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyLF0rUuTsXvHcmBu8XZ9li_6_hZqEZRfsI5vmxFsvXFX-SqImtZmJASvdu11_-w_fUog/exec';
const PORTAL_BASE_URL = 'https://shubhang2k5.github.io/tngl-onboarding-portal/';

// ==================== MASTER CONFIGURATION (EDITABLE SITE CONTENT) ====================
const JOINING_DAY_DOCUMENTS = [
  'Signed Offer Letter + Joining Report copy',
  'Original ID proof + PAN Card',
  'Blood group proof & medical fitness records',
  '4 passport photos + education/experience copies'
];

const SITE_DATA = {
  APPS_SCRIPT_URL,
  PORTAL_BASE_URL,
  ENABLE_DEV_TEST_FILL: true,
  demoAuth: {
    token: 'TNGL-7K9P2A',
    passcode: '123456'
  },
  defaultBroadcast: '<strong>Safety Induction:</strong> Tomorrow 9:30 AM · Safety Center',
  hrChannelEmail: 'hr.tngl@jsw.in',
  securityRosterEmail: 'security.tngl@jsw.in',
  joiningDayDocuments: JOINING_DAY_DOCUMENTS,

  preArrivalDocs: {
    new_joinee: JOINING_DAY_DOCUMENTS.map((label, index) => ({
      id: `nj_d${index + 1}`,
      label
    })),
    intern: [
      { id: 'in_d1', label: 'Signed college internship NOC / bonafide letter' },
      { id: 'in_d2', label: 'Original College ID Card + Govt ID proof' },
      { id: 'in_d3', label: 'Blood group proof & emergency contact' },
      { id: 'in_d4', label: '2 passport photos + HR onboarding slip' }
    ]
  },

  checklists: {
    new_joinee: [
      {
        id: 'nj_1',
        stepKey: 'Step1_GatePass',
        owner: 'Security/Admin',
        title: 'Day 1 · Temporary Gate Pass',
        subtitle: 'Main Gate 1 Security',
        tag: 'Day 1',
        tagStyle: 'badge-blue',
        location: 'Main Gate 1 Security Desk',
        timings: '8:00 AM – 6:00 PM',
        docs: 'Offer Letter + Govt ID',
        deskExt: '2101',
        helpdeskCat: 'safety'
      },
      {
        id: 'nj_2',
        stepKey: 'Step2_Safety',
        owner: 'Security/Admin',
        title: 'Day 1 · Plant Safety Induction',
        subtitle: 'Safety Training Center',
        tag: 'Day 1',
        tagStyle: 'badge-blue',
        location: 'Safety Training Center (Near Gate 2)',
        timings: '9:30 AM Morning Batch',
        docs: 'Temporary Gate Pass + Govt ID',
        deskExt: '2150',
        helpdeskCat: 'safety'
      },
      {
        id: 'nj_3',
        stepKey: 'Step3_MedicalPPE',
        owner: 'Security/Admin',
        title: 'Day 2 · Medical Checkup & PPE Issue',
        subtitle: 'OHC & Safety Store',
        tag: 'Day 2',
        tagStyle: 'badge-blue',
        location: 'OHC Block & Central PPE Store',
        timings: '9:00 AM – 1:00 PM',
        docs: 'Safety Induction Slip + Blood Group Proof',
        deskExt: '2300',
        helpdeskCat: 'safety'
      },
      {
        id: 'nj_4',
        stepKey: 'Step4_Biometric',
        owner: 'HR',
        title: 'Day 3 · Biometric & ID Card Setup',
        subtitle: 'HR Admin Block, Room 104',
        tag: 'Day 3',
        tagStyle: 'badge-blue',
        location: 'HR Admin Block, Room 104',
        timings: '10:00 AM – 4:30 PM',
        docs: 'Joining Report + 2 Passport Photos',
        deskExt: '2104',
        helpdeskCat: 'hr'
      },
      {
        id: 'nj_5',
        stepKey: 'Step5_IT_myJSW',
        owner: 'IT',
        title: 'Day 4 · IT Email & myJSW Portal Access',
        subtitle: 'Corporate IT Helpdesk',
        tag: 'Day 4',
        tagStyle: 'badge-blue',
        location: 'Admin IT Desk, Ground Floor',
        timings: '10:30 AM – 5:00 PM',
        docs: 'Employee ID + HR Onboarding Confirmation',
        deskExt: '2400',
        helpdeskCat: 'it'
      }
    ],
    intern: [
      {
        id: 'in_1',
        stepKey: 'Step1_GatePass',
        owner: 'HR',
        title: 'Day 1 · Intern Gate Pass & HR Slip',
        subtitle: 'Gate 1 & HR Room 104',
        tag: 'Day 1',
        tagStyle: 'badge-blue',
        location: 'Main Gate 1 → HR Admin Room 104',
        timings: '9:00 AM – 4:00 PM',
        docs: 'College NOC + College ID + Govt ID',
        deskExt: '2104',
        helpdeskCat: 'hr'
      },
      {
        id: 'in_2',
        stepKey: 'Step2_Safety',
        owner: 'Security/Admin',
        title: 'Day 1 · Plant Safety Briefing',
        subtitle: 'Safety Training Center',
        tag: 'Day 1',
        tagStyle: 'badge-blue',
        location: 'Safety Training Center (Near Gate 2)',
        timings: '9:30 AM Batch',
        docs: 'Intern Gate Pass + HR Slip',
        deskExt: '2150',
        helpdeskCat: 'safety'
      },
      {
        id: 'in_3',
        stepKey: 'Step3_MedicalPPE',
        owner: 'Security/Admin',
        title: 'Day 2 · Intern PPE Kit Issue',
        subtitle: 'Central Safety Store',
        tag: 'Day 2',
        tagStyle: 'badge-blue',
        location: 'Central PPE Store (Near Gate 2)',
        timings: '10:00 AM – 2:00 PM',
        docs: 'Safety Briefing Stamp',
        deskExt: '2152',
        helpdeskCat: 'safety'
      },
      {
        id: 'in_4',
        stepKey: 'Step4_Biometric',
        owner: 'Candidate',
        title: 'Day 3 · Mentor & Project Department Reporting',
        subtitle: 'Assigned Plant / Dept Office',
        tag: 'Day 3',
        tagStyle: 'badge-blue',
        location: 'Assigned Department Head Office',
        timings: '10:00 AM onwards',
        docs: 'PPE Kit + Intern Pass',
        deskExt: '2104',
        helpdeskCat: 'hr'
      }
    ]
  },

  faqs: {
    new_joinee: [
      {
        id: 'faq_nj_1',
        q: 'What are the expectations during the probation period?',
        a: 'Full-time new joinees undergo a 6-month probation period (12 months for GETs/MTs) focused on plant safety compliance, functional KRA delivery, and mandatory safety/technical module completion. Mid-point and final reviews with your Reporting Manager & HR confirm confirmation.'
      },
      {
        id: 'faq_nj_2',
        q: 'Which tools and system accesses will I get, and by when?',
        a: 'Day 3–4: Biometric gate & attendance access (Room 104). Day 5–7: Official @jsw.in email, Microsoft Teams, and myJSW (Darwinbox) self-service login. Role-specific SAP/plant module access is raised by your Reporting Manager on the IT Portal in Week 2.'
      },
      {
        id: 'faq_nj_3',
        q: 'What nearby places and facilities are available for families?',
        a: 'Vidyanagar Township offers JSW Sanjeevani Multi-Specialty Hospital, Jindal Vidya Mandir (CBSE school), shopping complex, banks/ATMs, sports club, and parks. Hampi (30 km) and Ballari (35 km) are easily accessible for weekend family outings.'
      },
      {
        id: 'faq_nj_4',
        q: 'Which bank account should I use for salary crediting?',
        a: 'JSW Energy supports zero-balance Corporate Salary Accounts with partner banks (HDFC, ICICI, SBI, and Axis Bank). You can either link an existing account in one of these banks or open a new corporate salary account during Week 1 bank camp at HR Admin Block.'
      },
      {
        id: 'faq_nj_5',
        q: 'What are the local holidays and Work-From-Home (WFH) policies?',
        a: 'TNGL follows the Karnataka Industrial & Plant Holiday Calendar (10–12 declared holidays annually, viewable on myJSW). Because TNGL is a continuous power generation facility, plant & site roles work on-site; WFH is not applicable for plant operations.'
      },
      {
        id: 'faq_nj_6',
        q: 'How do I get a laptop or desktop workstation?',
        a: 'Your department raises a hardware indent via IT Asset Management upon joining. Laptops/desktops are issued at Admin IT Desk (Ground Floor, Ext. 2400) within 3–5 working days after Employee ID generation. Carry your ID card during collection.'
      },
      {
        id: 'faq_nj_7',
        q: 'What is the notice period and flexibility in joining date?',
        a: 'Standard notice period is 30 days during probation and 60–90 days post-confirmation (as specified in your Appointment Letter). Any joining date extension must be approved in writing by your Talent Acquisition SPOC at least 5 days before your original DOJ.'
      },
      {
        id: 'faq_nj_8',
        q: 'What relocation assistance, reimbursements, and housing are provided?',
        a: 'Eligible outstation joinees receive up to 15 days of initial transit accommodation in Vidyanagar Township, travel fare reimbursement, and household goods shifting reimbursement as per your Offer Letter grade caps. Submit original GST bills on myJSW within 30 days of joining.'
      },
      {
        id: 'faq_nj_9',
        q: 'How do I get my Gate 1 Pass and what documents are needed on Day 1?',
        a: 'Report at Main Gate 1 Security Desk (24×7, Ext. 2101) with your signed Offer Letter and original Government Photo ID (Aadhaar/PAN/Passport) for a Temporary Gate Pass before heading to HR Room 104.'
      },
      {
        id: 'faq_nj_10',
        q: 'Where is Safety Induction & PPE issue, and what are the bus timings?',
        a: 'Plant Safety Induction (9:30 AM batch) and OHC medical/PPE issue (closed-toe shoes required) take place at Safety Center near Gate 2 (Ext. 2150). Free JSW shuttle buses run between Vidyanagar Township and Main Gate 1 starting 06:30 AM, 07:45 AM, and 08:30 AM.'
      }
    ],
    intern: [
      {
        id: 'faq_in_1',
        q: 'What are the expectations and evaluation criteria during my internship?',
        a: 'Interns are expected to follow 100% plant PPE & safety protocols, maintain daily biometric/register attendance, and work closely with their assigned Department Mentor on a defined project problem statement. Final project presentation & mentor sign-off are required for certificate issue.'
      },
      {
        id: 'faq_in_2',
        q: 'Which tools and system accesses will I get as an Intern?',
        a: 'Day 1–2: Intern Gate Pass and Safety clearance. Day 3: Departmental workstation access and guest/project Wi-Fi credentials via your Mentor & Admin IT Desk (Ext. 2400). External USB drives and unauthorized cloud uploads are restricted per plant IT policy.'
      },
      {
        id: 'faq_in_3',
        q: 'How are internship stipend, attendance, and bank details handled?',
        a: 'If your internship carries a stipend, submit a cancelled cheque/passbook copy of any active personal savings bank account (with IFSC) to HR Room 104 in Week 1. Monthly stipend is processed based on verified attendance logs.'
      },
      {
        id: 'faq_in_4',
        q: 'Will I be provided a laptop or desktop for project work?',
        a: 'Interns are allotted a shared or dedicated departmental desktop workstation arranged by their Project Mentor. Bringing personal laptops inside core plant zones requires prior Security & IT approval at Gate 1.'
      },
      {
        id: 'faq_in_5',
        q: 'What are the working hours, local holidays, and leave rules for Interns?',
        a: 'General shift timings are 9:00 AM – 5:30 PM (Monday–Saturday, with 2nd/4th Saturdays or weekly offs as per assigned department). TNGL declared plant holidays apply. Any college exam leave must be pre-approved by your Mentor and Site HR.'
      },
      {
        id: 'faq_in_6',
        q: 'What hostel/transit accommodation and township facilities can Interns use?',
        a: 'Outstation interns allotted hostel/transit rooms in Vidyanagar Township can use the Township Dining Halls, Medical Center (24×7), sports courts, and free JSW shuttle buses between Township and Main Gate 1.'
      },
      {
        id: 'faq_in_7',
        q: 'How do I get my Intern Gate 1 Pass, Safety Induction & PPE?',
        a: 'Present your College NOC, College ID, and Govt Photo ID at Main Gate 1 / HR Room 104 (Ext. 2104) for your Intern Gate Pass, then complete Safety Briefing & OHC/PPE clearance at Safety Center (Gate 2, Ext. 2150) wearing closed-toe shoes.'
      }
    ]
  },

  mapPins: {
    gate1: { num: '1', expect: 'Gate pass & ID check', carry: 'Offer letter + Govt ID', tel: '+918395252101', mapUrl: 'https://www.google.com/maps/search/?api=1&query=JSW+Energy+Vijayanagar+Toranagallu+Main+Gate', landmark: 'Primary Security Gate · Carry Offer Letter & Govt ID for day pass', hours: '24×7', ext: '2101', copyText: 'JSW TNGL Main Gate 1 Security Desk (Ext. 2101)',
      title: 'Main Gate 1',
      badge: 'Gate Entry',
      badgeClass: 'badge-blue',
      desc: 'Main entry for joinees and interns. Bring your letter and ID for a day pass.',
      meta: '24×7 · Ext. 2101'
    },
    safety: { num: '2', title: 'Safety & OHC (Gate 2)', expect: 'Safety induction, OHC check & PPE', carry: 'Gate pass, closed shoes, blood group proof', tel: '+918395252150', mapUrl: 'https://www.google.com/maps/search/?api=1&query=JSW+Energy+Vijayanagar+Safety+Center+Toranagallu', landmark: 'Near Gate 2 · Mandatory safety briefing & PPE clearance before entry', hours: '9:00 AM – 5:00 PM', ext: '2150', copyText: 'JSW TNGL Safety Training Center, Near Gate 2 (Ext. 2150)',
      title: 'Safety Center (Gate 2)',
      badge: 'Safety & OHC',
      badgeClass: 'badge-blue',
      desc: 'Safety briefing and PPE sign-off before plant entry.',
      meta: '9:30 AM batch · Ext. 2150'
    },
    hr: { num: '3', expect: 'Doc verification, biometric & ID card', carry: 'Originals, 1 photocopy set, 4 photos', tel: '+918395252104', mapUrl: 'https://www.google.com/maps/search/?api=1&query=JSW+Energy+Vijayanagar+Admin+Block+Toranagallu', landmark: 'Admin Building, 1st Floor · Joining verification, biometrics & ID cards', hours: 'Mon–Sat · 9:30 AM – 5:30 PM', ext: '2104', copyText: 'JSW TNGL HR Admin Block, Room 104 (Ext. 2104)',
      title: 'HR Block · Room 104',
      badge: 'HR & ID',
      badgeClass: 'badge-blue',
      desc: 'Joining formalities, biometrics, ID cards, and intern check-in.',
      meta: 'Mon–Sat · 9:30 AM – 5:30 PM · Ext. 2104'
    },
    ohc: { num: '4', title: 'Plant Canteen', expect: 'Hot meals, tea & snacks during duty hours', carry: 'Temporary gate pass or Employee ID', tel: '+918395252512', mapUrl: 'https://www.google.com/maps/search/?api=1&query=JSW+Energy+Vijayanagar+Canteen+Toranagallu', landmark: 'Central Admin Wing · Breakfast, Lunch & Tea', hours: '7:30 AM – 9:30 PM', ext: '2512', copyText: 'JSW TNGL Plant Canteen (Ext. 2512)',
      badge: 'Dining',
      badgeClass: 'badge-emerald',
      desc: 'Hot meals, tea & snacks on duty.',
      meta: '7:30 AM – 9:30 PM · Ext. 2512'
    },
    township: { num: '5', title: 'Township Shuttle Drop', expect: 'Shuttle boarding bay & Vidyanagar Township entry', carry: 'Gate pass or Offer Letter', tel: '+918395252500', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Vidyanagar+Township+Toranagallu', landmark: 'East of Plant Zone · Guest house, hostel blocks, dining & shuttle hub', hours: '24×7 Shuttle Bay', ext: '2500', copyText: 'JSW Vidyanagar Township Shuttle Drop (Ext. 2500)',
      badge: 'Shuttle',
      badgeClass: 'badge-emerald',
      desc: 'Shuttle boarding bay & Vidyanagar Township entry.',
      meta: '24×7 · Ext. 2500'
    }
  },

  buses: {
    to_plant: [
      { time: '06:30 AM', route: 'Township → Main Gate 1 & HR Block', stop: 'Sector 1 & 2 Stops', tag: 'Shift A' },
      { time: '07:45 AM', route: 'Township → Gate 1, Safety & Admin', stop: 'All Township Stops', tag: 'Morning' },
      { time: '08:30 AM', route: 'Township → HR Admin & Plant Gates', stop: 'Township Main Gate', tag: 'Day Shift' },
      { time: '01:15 PM', route: 'Township → Main Gate 1', stop: 'Sector 2 & 4 Stops', tag: 'Shift B' }
    ],
    to_township: [
      { time: '05:15 PM', route: 'Admin & Gate 1 → Vidyanagar Township', stop: 'All Township Stops', tag: 'General' },
      { time: '06:15 PM', route: 'Plant Gates → Vidyanagar Township', stop: 'Sector 1–4 Stops', tag: 'Evening' },
      { time: '10:15 PM', route: 'Main Gate 1 → Vidyanagar Township', stop: 'Main Township Gate', tag: 'Night' }
    ]
  },

  township: [
    { id: 'tw1', cat: 'housing', title: 'Guest House & Hostel Blocks', badge: 'Housing', badgeClass: 'badge-blue', desc: 'Transit rooms & intern hostels via Estate. Good Jio/Airtel 5G coverage.', location: 'Estate Office', hours: '24×7 Check-in', ext: '2500', tel: '+918395252500', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Vidyanagar+Township+Toranagallu' },
    { id: 'tw2', cat: 'food', title: 'Canteen & Dining Halls', badge: 'Meals', badgeClass: 'badge-emerald', desc: 'B: 7:30–9:30 AM · L: 12:30–2:30 PM · D: 8:00–9:30 PM (Township & Plant).', location: 'Central Dining', hours: '7:30 AM – 9:30 PM', ext: '2512', tel: '+918395252512', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Vidyanagar+Township+Dining+Hall+Toranagallu' },
    { id: 'tw3', cat: 'medical', title: 'Medical / OHC & Pharmacy', badge: '24×7', badgeClass: 'badge-crimson', desc: 'Sanjeevani clinic, emergency pharmacy, and ambulance dispatch.', location: 'OHC & Township Clinic', hours: '24×7', ext: '2310', tel: '+918395252310', mapUrl: 'https://www.google.com/maps/search/?api=1&query=JSW+Sanjeevani+Hospital+Toranagallu' },
    { id: 'tw4', cat: 'recreation', title: 'ATM & Sports Complex', badge: 'Essentials', badgeClass: 'badge-blue', desc: 'SBI/HDFC ATMs, grocery mart, gym & courts (carry sports shoes).', location: 'Shopping & Sports Ctr', hours: '6:00 AM – 9:00 PM', ext: '2520', tel: '+918395252520', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Vidyanagar+Sports+Complex+Toranagallu' }
  ],

  helpdesk: [
    { id: 'hd1', cat: 'hr', title: 'HR & ID Desk', badge: 'HR', badgeClass: 'badge-blue', desc: 'ID card, biometric setup, and onboarding document check.', meta: 'HR Block, Rm 104 · 9:30 AM – 5:30 PM', ext: '2104', email: 'hr.tngl@jsw.in', reportCat: 'HR & Onboarding Docs' },
    { id: 'hd2', cat: 'safety', title: 'Safety & PPE Desk', badge: 'Safety', badgeClass: 'badge-blue', desc: 'Safety induction slots, helmet/shoes sizing, and plant rules.', meta: 'Safety Center (Gate 2) · 9:00 AM – 5:00 PM', ext: '2150', email: 'safety.tngl@jsw.in', reportCat: 'Safety / OHC & PPE' },
    { id: 'hd3', cat: 'safety', title: 'Main Gate 1 Security', badge: 'Gate', badgeClass: 'badge-blue', desc: 'Temporary gate pass assistance and entry clearance.', meta: 'Main Gate 1 · 24×7', ext: '2101', email: 'security.tngl@jsw.in', reportCat: 'Gate Pass & Security' },
    { id: 'hd4', cat: 'it', title: 'IT & myJSW Support', badge: 'IT', badgeClass: 'badge-emerald', desc: 'Official email, Wi-Fi access, laptop, and myJSW login help.', meta: 'Admin IT Desk · 9:30 AM – 5:30 PM', ext: '2400', email: 'it.tngl@jsw.in', reportCat: 'IT & Access' },
    { id: 'hd5', cat: 'township', title: 'Township & Transport', badge: 'Township', badgeClass: 'badge-blue', desc: 'Shuttle schedules, bus passes, and guest house/hostel queries.', meta: 'Estate Office · 9:30 AM – 5:30 PM', ext: '2500', email: 'estate.tngl@jsw.in', reportCat: 'Township Facility' }
  ]
};
