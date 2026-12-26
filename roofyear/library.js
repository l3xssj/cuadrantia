/* Starter library. Lives and unit costs are the middle of ranges published in 2026 by effortlesshoa.com and by
   thehoaguide.com (useful lives from Fannie Mae Form 4099.F). A null cost means we found no published figure: get a bid. */
(function (root) {
  const S1 = 'Roofyear starter figure (range published by effortlesshoa.com, 2026). Replace with a local bid.';
  const CATS = { roof: 'Roofs and gutters', paving: 'Paving', paint: 'Painting', fence: 'Fences and gates', pool: 'Pool', grounds: 'Grounds', building: 'Buildings', systems: 'Building systems' };
  const L = [
    // name, category, unit, useful life, life range, unit cost, cost range
    ['Shingle roof', 'roof', 'square', 22, '18 to 30', 500, '$350 to $650'],
    ['Tile roof', 'roof', 'square', 50, '40 to 75', 1450, '$900 to $2,000'],
    ['Standing-seam metal roof', 'roof', 'square', 50, '40 to 70', 1400, '$1,000 to $1,800'],
    ['Flat roof, TPO or PVC', 'roof', 'sq ft', 20, '15 to 25', 9.5, '$5 to $14'],
    ['Flat roof, modified bitumen', 'roof', 'sq ft', 20, '15 to 25', 8.5, '$5 to $12'],
    ['Gutters and downspouts', 'roof', 'linear ft', 10, '10', null, ''],
    ['Asphalt overlay', 'paving', 'sq ft', 20, '15 to 25', 2.75, '$1.50 to $4'],
    ['Asphalt sealcoat', 'paving', 'sq ft', 4, '3 to 5', 0.35, '$0.20 to $0.50'],
    ['Concrete sidewalk repairs', 'paving', 'allowance', 10, '', null, ''],
    ['Stucco painting', 'paint', 'sq ft', 10, '7 to 12', 3, '$1.50 to $4.50'],
    ['Siding painting', 'paint', 'sq ft', 7, '5 to 10', 2.75, '$1.50 to $4'],
    ['Metal fence painting', 'paint', 'linear ft', 7, '5 to 10', 9, '$5 to $13'],
    ['Interior hallway painting', 'paint', 'allowance', 8, '', null, ''],
    ['Wood fence', 'fence', 'linear ft', 18, '15 to 20', 47.5, 'about $47.50'],
    ['Vinyl fence', 'fence', 'linear ft', 25, '25', null, ''],
    ['Chain-link fence', 'fence', 'linear ft', 40, '40', null, ''],
    ['Wrought iron fence', 'fence', 'linear ft', 50, '50', null, ''],
    ['Vehicle gate operator', 'fence', 'each', 10, '', null, ''],
    ['Pool replaster', 'pool', 'each', 10, 'about 10', 16500, 'about $16,500'],
    ['Pool pump and filter equipment', 'pool', 'each', 12, 'about 12', 6250, 'about $6,250'],
    ['Pool deck', 'pool', 'sq ft', 13, 'about 13', 7.5, 'about $7.50'],
    ['Pool furniture', 'pool', 'allowance', 5, '', null, ''],
    ['Cluster mailboxes', 'grounds', 'each', 20, 'about 20', 3250, 'about $3,250'],
    ['Irrigation system', 'grounds', 'zone', 20, 'about 20', 1050, 'about $1,050'],
    ['Site light poles', 'grounds', 'pole', 25, 'about 25', 4000, 'about $4,000'],
    ['Playground', 'grounds', 'each', 18, 'about 18', 47500, 'about $47,500'],
    ['Entrance monument sign', 'grounds', 'each', 25, 'about 25', 21500, 'about $21,500'],
    ['Retaining wall repairs', 'grounds', 'allowance', 25, '', null, ''],
    ['Retention pond dredging', 'grounds', 'allowance', 20, '', null, ''],
    ['Vinyl windows', 'building', 'each', 30, '30', null, ''],
    ['Common doors', 'building', 'each', 25, '', null, ''],
    ['Balcony or deck repairs', 'building', 'allowance', 15, '', null, ''],
    ['Clubhouse furnishings', 'building', 'allowance', 10, '', null, ''],
    ['Hallway carpet', 'building', 'allowance', 10, '', null, ''],
    ['Elevator modernization', 'systems', 'each', 25, '', null, ''],
    ['Fire alarm panel', 'systems', 'each', 15, '', null, ''],
    ['Common HVAC unit', 'systems', 'each', 15, '', null, ''],
    ['Water heater or boiler', 'systems', 'each', 15, '', null, ''],
    ['Security cameras and access control', 'systems', 'allowance', 8, '', null, '']
  ].map(r => ({ name: r[0], cat: r[1], unit: r[2], ul: r[3], lifeRange: r[4], unitCost: r[5], costRange: r[6], source: r[5] === null ? '' : S1 }));

  /* Reminders checked against the statute text in December 2026. */
  const STATES = {
    CA: ['California', 'The board must have a visual inspection done at least every three years as part of the reserve study, and review the study every year, when major components are worth at least half the gross budget.', 'Civil Code 5550', 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=5550'],
    CO: ['Colorado', 'Associations need a written policy on when they do a reserve study. For that policy, the statute says a study done internally is enough.', 'C.R.S. 38-33.3-209.5', 'https://law.justia.com/codes/colorado/title-38/real-property/interests-in-land/article-33-3/part-2/section-38-33-3-209-5'],
    FL: ['Florida', 'Condominium buildings of three or more habitable stories need a structural integrity reserve study done or verified by a licensed engineer, a licensed architect or a certified reserve specialist. Roofyear cannot replace that study.', 'Section 718.112(2)(g)', 'http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0718/Sections/0718.112.html'],
    HI: ['Hawaii', 'A study not prepared by an independent reserve study preparer must be reviewed by one at least every three years.', 'HRS 514B-148', 'https://www.capitol.hawaii.gov/hrscurrent/Vol12_Ch0501-0588/HRS0514B/HRS_0514B-0148.htm'],
    MD: ['Maryland', 'Required condominium studies must be prepared by a person with set qualifications, such as a licensed architect or engineer or a certified reserve specialist. Use Roofyear between those studies.', 'Real Property 11-109.4', 'http://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&enactments=false&section=11-109.4'],
    NV: ['Nevada', 'The five-year study must be conducted by a person with a state permit, except in some communities of 20 or fewer homes in small counties. The board reviews the results every year.', 'NRS 116.31152', 'https://www.leg.state.nv.us/nrs/nrs-116.html'],
    OR: ['Oregon', 'The board must do a reserve study, or review and update the existing one, every year.', 'ORS 94.595', 'https://www.oregonlegislature.gov/bills_laws/ors/ors094.html'],
    VA: ['Virginia', 'The condominium board must study reserves at least every five years and review the results at least every year.', 'Section 55.1-1965', 'https://law.lis.virginia.gov/vacode/title55.1/chapter19/section55.1-1965/'],
    WA: ['Washington', 'Unless the association is exempt, the study is updated every year, and at least every third year a reserve study professional must prepare it after a site visit.', 'RCW 64.90.545', 'https://app.leg.wa.gov/rcw/default.aspx?cite=64.90.545']
  };
  const NAMES = 'AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',').map(s => [s.slice(0, 2), s.slice(3)]);

  let n = 0; const c = (name, cat, qty, unit, unitCost, ul, rul, source) => ({ id: 's' + (++n), name, cat, qty, unit, unitCost, ul, rul, source: source || S1, note: '' });
  const sample = () => { n = 0; return { v: 1, sample: true, name: 'Juniper Court Townhomes', place: 'Fort Collins', state: 'CO', units: 24, startYear: 2027, startBalance: 61500, budget: 93600, contribution: 9400, increase: 0.03, interest: 0.02, inflation: 0.03, threshold: 15000, fullBy: 15, plan: 'threshold', custom: '', specials: [], groups: [], preparedBy: 'Juniper Court board', visitDate: '2026-11-14', notes: '',
    components: [
      c('Shingle roofs, buildings A to F', 'roof', 260, 'square', 500, 22, 9), c('Asphalt overlay, main drive', 'paving', 21000, 'sq ft', 2.75, 20, 6),
      c('Asphalt sealcoat', 'paving', 21000, 'sq ft', 0.35, 4, 1), c('Siding painting', 'paint', 26000, 'sq ft', 2.75, 8, 3),
      c('Wood perimeter fence', 'fence', 640, 'linear ft', 47.5, 18, 4), c('Cluster mailboxes', 'grounds', 2, 'each', 3250, 20, 11),
      c('Site light poles', 'grounds', 6, 'pole', 4000, 25, 13), c('Entrance monument sign', 'grounds', 1, 'each', 21500, 25, 16)
    ] }; };
  const api = { CATS, LIB: L, STATES, NAMES, sample };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Lib = api;
})(typeof self !== 'undefined' ? self : this);
