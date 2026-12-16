/**
 * Our reading of how the ECSF key knowledge and key skills build on each other. ECSF lists
 * them per role profile without any order: these links are ours, and only recommend an
 * order, they never lock anything.
 *
 * Each entry: the item, its parent in the tree (null for a root), then what else it builds
 * on. Items are named by their aptitude (k knowledge, s know-how, b soft skill) and the
 * start of their English text, enough to tell them apart.
 */
export const ECSF_TREE: [string, string | null, ...string[]][] = [
  // ---- roots ---------------------------------------------------------------------
  ['k:Computer networks security', null],
  ['k:Operating systems security', null],
  ['k:Computer programming', null],
  ['k:Cyber threats', null],
  ['k:Cybersecurity standards, methodologies', null],
  ['k:Cybersecurity related laws', null],
  ['k:Cybersecurity-related technologies', null],
  ['k:Management practices', null],
  ['b:Collaborate with other team members', null],
  ['b:Understand, practice and adhere to ethical', null],
  ['b:Organise and work in a systematic', null],
  ['b:Think creatively', null],
  ['b:Work under pressure', null],

  // ---- systems, networks and solutions ---------------------------------------------
  [
    'k:Computer systems vulnerabilities',
    'k:Operating systems security',
    'k:Computer networks security',
  ],
  ['k:Information technology (IT) and operational', 'k:Computer networks security'],
  ['s:Work on operating systems', 'k:Operating systems security', 'k:Computer networks security'],
  [
    'k:Cybersecurity controls and solutions',
    'k:Cybersecurity-related technologies',
    'k:Computer networks security',
    'k:Operating systems security',
  ],
  ['k:Cybersecurity recommendations and best', 'k:Cybersecurity controls and solutions'],
  ['s:Configure solutions', 'k:Cybersecurity controls and solutions', 'k:Cybersecurity policies'],
  ['s:Integrate cybersecurity solutions', 's:Configure solutions', 's:Work on operating systems'],
  [
    's:Assess the security and performance',
    's:Integrate cybersecurity solutions',
    'k:Testing procedures',
  ],
  [
    's:Implement cybersecurity recommendations',
    'k:Cybersecurity recommendations and best',
    's:Configure solutions',
  ],
  [
    's:Identify and solve cybersecurity-related issues',
    'k:Cybersecurity controls and solutions',
    'k:Computer systems vulnerabilities',
  ],
  [
    'k:Offensive and defensive security practices',
    'k:Cybersecurity controls and solutions',
    'k:Cybersecurity attack procedures',
  ],
  ['k:Cybersecurity trends', 'k:Cybersecurity-related technologies', 'k:Cyber threats'],
  ['s:Monitor new advancements', 'k:Cybersecurity trends'],
  ['k:Testing standards', 'k:Cybersecurity standards, methodologies'],
  ['k:Testing procedures', 'k:Testing standards'],
  [
    'k:Monitoring, testing and evaluating',
    'k:Cybersecurity controls and solutions',
    'k:Testing procedures',
  ],

  // ---- software -------------------------------------------------------------------
  ['s:Develop code, scripts', 'k:Computer programming'],
  ['k:Secure coding', 'k:Computer programming', 'k:Computer systems vulnerabilities'],
  ['k:Secure development lifecycle', 'k:Secure coding', 'k:Testing procedures'],
  ['s:Review codes', 'k:Secure coding', 's:Develop code, scripts'],

  // ---- threats and intelligence ------------------------------------------------------
  ['k:Cyber threat actors', 'k:Cyber threats'],
  ['k:Advanced and persistent', 'k:Cyber threat actors'],
  ['k:Cybersecurity attack procedures', 'k:Cyber threats', 'k:Computer systems vulnerabilities'],
  ['k:Threat actors Tactics', 'k:Cyber threat actors', 'k:Cybersecurity attack procedures'],
  ['k:Cybersecurity risks', 'k:Cyber threats', 'k:Computer systems vulnerabilities'],
  [
    'k:Cyber Threat Intelligence (CTI) sharing',
    'k:Cybersecurity standards, methodologies',
    'k:Cyber threat actors',
  ],
  ['k:Cross-domain', 'k:Cyber threats'],
  ['s:Identify non-cyber events', 'k:Cross-domain'],
  [
    's:Collect, analyse and correlate cyber threat',
    'k:Cyber threats',
    'k:Cyber Threat Intelligence (CTI) sharing',
  ],
  [
    's:Identify threat actors TTPs',
    'k:Threat actors Tactics',
    's:Collect, analyse and correlate cyber threat',
  ],
  ['s:Model threats', 's:Identify threat actors TTPs', 'k:Advanced and persistent'],
  ['s:Use and apply CTI platforms', 's:Collect, analyse and correlate cyber threat'],
  ['s:Automate threat intelligence', 's:Use and apply CTI platforms', 's:Develop code, scripts'],
  [
    's:Conduct technical analysis and reporting',
    's:Collect, analyse and correlate cyber threat',
    'b:Communicate, present and report',
  ],
  [
    'k:Responsible information disclosure',
    'k:Cybersecurity related laws',
    'k:Computer systems vulnerabilities',
  ],
  ['s:Anticipate cybersecurity threats', 'k:Cybersecurity trends', 'k:Cybersecurity risks'],
  ['k:Malware analysis tools', 'k:Cybersecurity attack procedures', 'k:Operating systems security'],

  // ---- offensive testing -------------------------------------------------------------
  ['k:Offensive and defensive security procedures', 'k:Offensive and defensive security practices'],
  ['k:Penetration testing standards', 'k:Testing standards', 'k:Cybersecurity attack procedures'],
  ['k:Penetration testing procedures', 'k:Penetration testing standards'],
  ['k:Penetration testing tools', 'k:Penetration testing procedures'],
  ['s:Use penetration testing tools', 'k:Penetration testing tools', 's:Work on operating systems'],
  [
    's:Identify and exploit vulnerabilities',
    's:Use penetration testing tools',
    'k:Computer systems vulnerabilities',
  ],
  [
    's:Conduct ethical hacking',
    's:Identify and exploit vulnerabilities',
    'b:Understand, practice and adhere to ethical',
  ],
  ['s:Perform social engineering', 's:Conduct ethical hacking'],
  [
    's:Decompose and analyse systems to identify weaknesses',
    'k:Computer systems vulnerabilities',
    'k:Cybersecurity controls and solutions',
  ],

  // ---- incident response -----------------------------------------------------------
  ['k:Incident handling standards', 'k:Cybersecurity standards, methodologies', 'k:Cyber threats'],
  ['k:Incident handling recommendations', 'k:Incident handling standards'],
  [
    'k:Incident handling tools',
    'k:Incident handling recommendations',
    'k:Operating systems security',
  ],
  [
    'k:Incident handling communication',
    'k:Incident handling standards',
    'b:Communicate, coordinate and cooperate',
  ],
  ['k:Computer Security Incident Response Teams', 'k:Incident handling standards'],
  ['s:Manage and analyse log files', 's:Work on operating systems', 'k:Computer networks security'],
  ['k:Secure Operation Centres', 'k:Incident handling standards', 's:Manage and analyse log files'],
  [
    's:Practice all technical, functional',
    'k:Incident handling tools',
    's:Manage and analyse log files',
    'k:Computer Security Incident Response Teams',
  ],

  // ---- forensics -------------------------------------------------------------------
  ['k:Criminal investigation procedures', 'k:Cybersecurity related laws'],
  [
    'k:Digital forensics standards',
    'k:Cybersecurity standards, methodologies',
    'k:Criminal investigation procedures',
  ],
  ['k:Digital forensics recommendations', 'k:Digital forensics standards'],
  [
    'k:Digital forensics analysis procedures',
    'k:Digital forensics recommendations',
    'k:Operating systems security',
  ],
  ['s:Collect information while preserving', 'k:Digital forensics analysis procedures'],
  [
    's:Identify, analyse and correlate cybersecurity events',
    's:Manage and analyse log files',
    'k:Digital forensics analysis procedures',
  ],
  [
    's:Develop and communicate, detailed',
    's:Identify, analyse and correlate cybersecurity events',
    'b:Explain and present digital evidence',
  ],
  ['b:Explain and present digital evidence', 'b:Communicate, present and report'],
  ['b:Work ethically and independently', 'b:Understand, practice and adhere to ethical'],

  // ---- governance and strategy -------------------------------------------------------
  ['k:Cybersecurity policies', 'k:Cybersecurity standards, methodologies'],
  ['k:Cybersecurity procedures', 'k:Cybersecurity policies'],
  ['k:Legacy cybersecurity procedures', 'k:Cybersecurity procedures'],
  ['k:Cybersecurity maturity models', 'k:Cybersecurity standards, methodologies'],
  ['k:Cybersecurity-related certifications', 'k:Cybersecurity standards, methodologies'],
  [
    'k:Ethical cybersecurity organisation',
    'k:Cybersecurity policies',
    'b:Understand, practice and adhere to ethical',
  ],
  ['k:Resource management', 'k:Management practices'],
  [
    's:Analyse and implement cybersecurity policies',
    'k:Cybersecurity policies',
    'k:Cybersecurity-related certifications',
  ],
  ['s:Analyse and comply', 'k:Cybersecurity related laws'],
  ['s:Define and apply maturity models', 'k:Cybersecurity maturity models'],
  [
    's:Design, apply, monitor and review Information',
    's:Analyse and implement cybersecurity policies',
    'k:Risk management standards',
  ],
  [
    's:Assess and enhance an organisation',
    's:Define and apply maturity models',
    'k:Cybersecurity risks',
  ],
  ['s:Establish a cybersecurity plan', 's:Assess and enhance an organisation'],
  ['s:Develop, champion and lead', 's:Establish a cybersecurity plan', 'k:Management practices'],
  [
    's:Anticipate required changes',
    's:Develop, champion and lead',
    's:Anticipate cybersecurity threats',
  ],
  ['s:Manage cybersecurity resources', 'k:Resource management'],
  ['s:Review and enhance security documents', 's:Analyse and implement cybersecurity policies'],
  ['b:Communicate, coordinate and cooperate', 'b:Collaborate with other team members'],
  ['b:Communicate, present and report', 'b:Collaborate with other team members'],
  ['b:Motivate and encourage', 'b:Collaborate with other team members'],
  [
    'b:Influence an organisation',
    'b:Communicate, coordinate and cooperate',
    'b:Motivate and encourage',
  ],

  // ---- risk ------------------------------------------------------------------------
  [
    'k:Risk management standards',
    'k:Cybersecurity standards, methodologies',
    'k:Cybersecurity risks',
  ],
  ['k:Risk management recommendations', 'k:Risk management standards'],
  ['k:Risk management tools', 'k:Risk management recommendations'],
  [
    's:Implement cybersecurity risk management',
    'k:Risk management recommendations',
    'k:Risk management tools',
  ],
  ['s:Analyse and consolidate', 's:Implement cybersecurity risk management'],
  [
    's:Build a cybersecurity risk-aware',
    's:Implement cybersecurity risk management',
    'b:Influence an organisation',
  ],
  [
    's:Enable business assets owners',
    's:Analyse and consolidate',
    'b:Communicate, present and report',
  ],
  ['s:Propose and manage risk-sharing', 's:Enable business assets owners'],

  // ---- architecture ----------------------------------------------------------------
  [
    'k:Security architecture reference models',
    'k:Cybersecurity controls and solutions',
    'k:Cybersecurity standards, methodologies',
  ],
  ['k:Privacy-Enhancing Technologies', 'k:Cybersecurity-related technologies'],
  [
    'k:Privacy-by-design',
    'k:Cybersecurity standards, methodologies',
    'k:Privacy-Enhancing Technologies',
  ],
  [
    'k:Cybersecurity-related requirements analysis',
    'k:Cybersecurity risks',
    'k:Security architecture reference models',
  ],
  [
    's:Conduct user and business security requirements',
    'k:Cybersecurity-related requirements analysis',
  ],
  [
    's:Decompose and analyse systems to develop',
    's:Conduct user and business security requirements',
    'k:Privacy-by-design',
  ],
  [
    's:Select appropriate specifications',
    's:Decompose and analyse systems to develop',
    'k:Cybersecurity controls and solutions',
  ],
  [
    's:Draw cybersecurity architectural',
    's:Select appropriate specifications',
    'k:Security architecture reference models',
  ],
  [
    's:Design systems and architectures',
    's:Draw cybersecurity architectural',
    'k:Privacy-by-design',
  ],
  [
    's:Propose cybersecurity architectures',
    's:Design systems and architectures',
    'b:Communicate, present and report',
  ],
  [
    's:Coordinate the integration',
    's:Propose cybersecurity architectures',
    's:Integrate cybersecurity solutions',
  ],
  ['s:Build resilience', 's:Design systems and architectures'],
  ['b:Guide and communicate with implementers', 'b:Communicate, coordinate and cooperate'],

  // ---- law and compliance ------------------------------------------------------------
  ['k:Legal, regulatory and legislative compliance', 'k:Cybersecurity related laws'],
  [
    'k:Legal, regulatory and legislative requirements on releasing',
    'k:Cybersecurity related laws',
    'k:Cybersecurity-related research',
  ],
  ['k:Privacy impact assessment', 'k:Legal, regulatory and legislative compliance'],
  ['s:Understand legal framework modifications', 's:Analyse and comply'],
  ['s:Conduct, monitor and review privacy', 'k:Privacy impact assessment'],
  [
    's:Comprehensive understanding',
    'k:Legal, regulatory and legislative compliance',
    'k:Management practices',
  ],
  [
    's:Carry out working-life practices',
    's:Comprehensive understanding',
    's:Conduct, monitor and review privacy',
  ],
  [
    's:Lead the development of appropriate',
    's:Understand legal framework modifications',
    'k:Cybersecurity policies',
  ],
  ['b:Explain and communicate data protection', 'b:Communicate, present and report'],
  ['b:Communicate, explain and adapt legal', 'b:Communicate, coordinate and cooperate'],

  // ---- audit -----------------------------------------------------------------------
  ['k:Auditing standards', 'k:Cybersecurity standards, methodologies'],
  ['k:Auditing-related certification', 'k:Auditing standards'],
  ['k:Conformity assessment', 'k:Auditing standards'],
  ['s:Follow and practice auditing', 'k:Auditing standards'],
  ['s:Apply auditing tools', 's:Follow and practice auditing'],
  ['s:Collect, evaluate, maintain', 's:Apply auditing tools'],
  [
    's:Analyse business processes',
    's:Collect, evaluate, maintain',
    'k:Monitoring, testing and evaluating',
  ],
  ['b:Audit with integrity', 'b:Understand, practice and adhere to ethical'],

  // ---- education ---------------------------------------------------------------------
  ['k:Cybersecurity education and training standards', 'k:Cybersecurity standards, methodologies'],
  ['k:Pedagogical standards', 'k:Cybersecurity education and training standards'],
  [
    'k:Cybersecurity awareness, education',
    'k:Cybersecurity education and training standards',
    'k:Pedagogical standards',
  ],
  ['s:Identify needs in cybersecurity awareness', 'k:Cybersecurity awareness, education'],
  ['s:Identify and select appropriate pedagogical', 'k:Pedagogical standards'],
  ['s:Utilise existing', 's:Identify needs in cybersecurity awareness'],
  [
    's:Design, develop and deliver learning',
    's:Identify needs in cybersecurity awareness',
    's:Identify and select appropriate pedagogical',
  ],
  [
    's:Develop cybersecurity exercises',
    's:Design, develop and deliver learning',
    'k:Offensive and defensive security practices',
  ],
  ['s:Develop evaluation programs', 's:Design, develop and deliver learning'],
  [
    's:Provide training towards',
    's:Design, develop and deliver learning',
    'k:Cybersecurity-related certifications',
  ],

  // ---- research ----------------------------------------------------------------------
  ['k:Multidiscipline aspect', 'k:Cross-domain'],
  ['k:Cybersecurity-related research', 'k:Multidiscipline aspect', 'k:Cybersecurity trends'],
  ['b:Generate new ideas', 'b:Think creatively'],
];
