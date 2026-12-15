/** Common xAPI / cmi5 verb IRIs. Modules may use any IRI. */
const adl = (v: string) => `http://adlnet.gov/expapi/verbs/${v}`;

export const Verbs = {
  launched: adl('launched'),
  initialized: adl('initialized'),
  attempted: adl('attempted'),
  completed: adl('completed'),
  passed: adl('passed'),
  failed: adl('failed'),
  answered: adl('answered'),
  experienced: adl('experienced'),
  terminated: adl('terminated'),
  commented: adl('commented'),
  created: 'http://activitystrea.ms/schema/1.0/create',
  updated: 'http://activitystrea.ms/schema/1.0/update',
  deleted: 'http://activitystrea.ms/schema/1.0/delete',
  earned: 'https://w3id.org/xapi/dod-isd/verbs/earned',
  joined: adl('registered'),
  reviewed: 'https://w3id.org/xapi/acrossx/verbs/evaluated',
  shared: 'http://activitystrea.ms/schema/1.0/share',
  scheduled: 'http://activitystrea.ms/schema/1.0/schedule',
  cancelled: 'http://activitystrea.ms/schema/1.0/cancel',
  attended: adl('attended'),
} as const;
