module.exports = {
  businessName: "Indianapolis Home Inspection Services",
  phoneDisplay: "(317) 537-0940",
  phoneTel: "3175370940",
  email: "crossroadleads@gmail.com",
  domain: "https://indianapolishomeinspectionservices.com",
  addressLocality: "Indianapolis",
  addressRegion: "IN",
  logoUrl: "https://indianapolishomeinspectionservices.com/logo.jpg",
  // Flat-rate price list, rendered into the Pricing section on index.html +
  // every city page (patch-hand-pages.js) and the mobile call bar / blog CTA
  // (template.js). Set within the ranges published in the blog's cost
  // guides so the site never contradicts itself. If you change a number
  // here, also update the cost FAQ answer on each page (visible text AND
  // FAQPage schema), which quotes the same figures.
  pricing: {
    fromPrice: 300,
    effective: "November 2026",
    homeTiers: [
      { size: "Under 1,200 sq ft", price: "$300" },
      { size: "1,200 – 2,199 sq ft", price: "$375" },
      { size: "2,200 – 3,199 sq ft", price: "$450" },
      { size: "3,200 – 4,199 sq ft", price: "$550" },
      { size: "4,200 – 5,000 sq ft", price: "$650" },
      { size: "Over 5,000 sq ft", price: "$650 + $100 per extra 1,000 sq ft" }
    ],
    otherInspections: [
      { name: "Condo / townhome", note: "Any size up to 2,000 sq ft", price: "$275" },
      { name: "Pre-listing (seller's) inspection", note: "Same scope as a buyer's inspection", price: "Same as home rates" },
      { name: "New construction — final walkthrough", note: "Before closing or the builder's final walk", price: "Same as home rates" },
      { name: "New construction — phase visit", note: "Pre-pour foundation or pre-drywall", price: "$275 per visit" },
      { name: "Commercial property", note: "Priced by building size and use", price: "Custom quote" }
    ],
    addOns: [
      { name: "Radon test", note: "48-hour continuous monitor", withInspection: "$150", standalone: "$195" },
      { name: "Sewer scope", note: "Camera inspection, house to street", withInspection: "$175", standalone: "$225" },
      { name: "Mold air sampling", note: "2 samples + lab report; extra samples $75 each", withInspection: "$325", standalone: "$375" }
    ],
    fineprint: "Prices cover the inspection and written report, including travel anywhere in our service area. Square footage is finished living space as listed on the MLS or county record."
  },
  // Suburb/service-area pages that already exist at the site root.
  // Used for the blog index sitemap entries and for choosing
  // relevant in-body links from article content.
  cities: [
    { name: "Indianapolis", file: "/" },
    { name: "Carmel", file: "/carmel" },
    { name: "Fishers", file: "/fishers" },
    { name: "Zionsville", file: "/zionsville" },
    { name: "Westfield", file: "/westfield" },
    { name: "Noblesville", file: "/noblesville" },
    { name: "Avon", file: "/avon" },
    { name: "Greenwood", file: "/greenwood" },
    { name: "Brownsburg", file: "/brownsburg" },
    { name: "Plainfield", file: "/plainfield" },
    { name: "Lawrence", file: "/lawrence" },
    { name: "Beech Grove", file: "/beech-grove" },
    { name: "Speedway", file: "/speedway" },
    { name: "Mooresville", file: "/mooresville" },
    { name: "Shelbyville", file: "/shelbyville" },
    { name: "Lebanon", file: "/lebanon" }
  ]
};
