/**
 * Pacific Applications — one page per surface use.
 *
 * The Products mega lists fifteen applications. Until now they all
 * pointed at one of six /spaces routes, so three quarters of the menu
 * led somewhere that never mentioned the thing the visitor clicked.
 * Each entry here gets its own /applications/<slug> page instead,
 * following the pattern Cosentino uses (/kitchens/kitchen-countertop,
 * /kitchens/kitchen-claddings, and so on): the application named, the
 * collections that actually suit it, and why.
 *
 * `space` links the application back to the broader room page, which
 * still exists and still gets traffic.
 *
 * Images are drawn from what is already in public/. Several are
 * approximations — a render standing in for a room we have not shot
 * yet — and are marked with a TODO so they are easy to find and
 * replace when real photography lands.
 */

import { APPLICATION_NAMES } from "@/data/application-names";

export interface ApplicationSection {
  eyebrow: string;
  headline: string;
  body: string;
  imageLabel: string;
  imageUrl: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface Application {
  slug: string;
  /** Menu label — matches the Products mega exactly (both read
   *  application-names.ts). */
  name: string;
  /** Breadcrumb / badge, e.g. "Applications · Kitchen". */
  badge: string;
  /** Page H1. */
  title: string;
  /** Hero standfirst, reused as the meta description. */
  description: string;
  /** The room page this belongs under. */
  space: { name: string; href: string };
  sections: ApplicationSection[];
  /**
   * The collections that may be specified for this application, and
   * nothing else. Engineered quartz is resin-bound, so UV and thermal
   * movement rule it out of anything outdoors or underfoot — the same
   * reason Cosentino sells Silestone for countertops, bathrooms and
   * furniture only and routes every facade and floor to Dekton.
   * Rendered on the page so the restriction is visible rather than
   * implied. See lib/application-rules for the product-page guard.
   */
  collections: { name: string; href: string }[];
  /** Slugs of two or three neighbouring applications. */
  related: string[];
  /**
   * Optional SEO block. Where present the page gets a longer, keyword-led
   * headline and intro, a spec table, and a visible FAQ backed by FAQPage
   * structured data.
   *
   * Written after reading how the category is served today: Cosentino's
   * bathroom page carries numbered sections, dense internal links and an
   * FAQ; Quantra's vanity category is a bare product grid with no copy at
   * all. The gap is substance — a page that answers what someone typing
   * "vanity top" actually wants to know (sizes, price basis, material,
   * where to buy) will outrank a grid.
   */
  seo?: {
    /** Overrides the <title>. Keep the head term first. */
    metaTitle: string;
    metaDescription: string;
    /** Terms the copy should genuinely cover, not stuff. */
    intro: string[];
    specs: { label: string; value: string }[];
    faqs: { question: string; answer: string }[];
  };
}

/** Collection shorthands, so the lists below stay readable. */
const C = {
  quartz: { name: "Quartz", href: "/products/quartz" },
  eclipse: { name: "Eclipse", href: "/products/quartz/chromia" },
  eco: { name: "Ecosurfaces", href: "/products/ecosurfaces" },
  granite: { name: "Granites", href: "/products/granites" },
  exotic: { name: "Exotic", href: "/products/exotic" },
  semiPrecious: { name: "Semi-Precious", href: "/products/semi-precious" },
  integra: { name: "Integra", href: "/products/integra" },
  vanity: { name: "Vanity", href: "/products/vanity" },
  centrepiece: {
    name: "Centrepiece Couture",
    href: "/products/centrepiece-couture",
  },
  translucent: { name: "Translucent", href: "/products/translucent" },
  beyondFinish: {
    name: "Beyond Stone",
    href: "/products/facades-and-finishes",
  },
} as const;

export const APPLICATIONS: Application[] = [
  {
    slug: "kitchen-countertops",
    name: APPLICATION_NAMES["kitchen-countertops"],
    badge: "Applications · Kitchen",
    title: "Countertops built for the way India cooks.",
    description:
      "Heat, knives, turmeric and oil, every day, for decades. The surface that takes the most punishment in the house.",
    space: { name: "Kitchens", href: "/spaces/kitchens" },
    sections: [
      {
        eyebrow: "Quartz",
        headline: "Non-porous, so nothing soaks in.",
        body: "Turmeric, oil and wine sit on the surface rather than in it, and wipe off. Engineered consistency means a long run of counter matches slab to slab — something no natural stone can promise. Never needs sealing.",
        imageLabel: "Quartz countertop",
        ctaLabel: "Explore Quartz",
        ctaHref: "/products/quartz",
        imageUrl: "/images/spaces/kitchens.png",
      },
      {
        eyebrow: "Thickness",
        headline: "2 cm for runs, 3 cm for spans.",
        body: "A 2 cm slab is the standard for a supported counter run. Go to 3 cm where the counter carries an unsupported overhang, or mitre a 2 cm edge to read as 4 cm or heavier without the weight.",
        imageLabel: "Counter detail",
        ctaLabel: "See all colours",
        ctaHref: "/products",
        imageUrl: "/projects/ruskin-kitchen-counter.jpg",
      },
    ],
    collections: [C.quartz, C.eclipse, C.eco, C.granite, C.exotic],
    related: ["kitchen-islands", "backsplashes", "washbasins"],
    seo: {
      metaTitle: "Kitchen Countertops in Quartz & Granite | Pacific Surfaces",
      metaDescription:
        "Quartz and granite kitchen countertops in 12, 20 and 30 mm, cut from 347 × 201 cm slabs. Quartz is non-porous and never needs sealing. Made in India.",
      intro: [
        "A kitchen countertop in India meets turmeric, oil, tea, a hot pan and a knife every day, and it is expected to look the same for decades. It is the surface that takes the most punishment in the house, so the material matters more here than anywhere else in the kitchen.",
        "Most Pacific kitchens are specified in engineered quartz. It is non-porous, so spills sit on the surface rather than soaking in and a wipe takes them off, and it never needs sealing. Because it is engineered, the colour and pattern hold from the first slab of a run to the last, so a long counter matches end to end. Pacific quartz is certified to NSF/ANSI 51 for food contact. Eclipse, our inlayered design quartz, and Ecosurfaces, our low crystalline silica surfaces, suit the same counters. Granite is the choice where natural stone is wanted: every slab is one of a kind, and it handles hot cookware better than almost any other countertop material, though it is porous and needs periodic sealing.",
        "Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, in 12, 20 and 30 mm. A 20 mm slab is the standard for a supported counter run; go to 30 mm where the counter carries an unsupported overhang, or mitre a 20 mm edge so it reads heavier without the weight. Granite thickness is confirmed per order, commonly 20 and 30 mm. Quartz finishes are Polished, Suede, Leathered and Matte, and the same design can carry on up the backsplash, across the island and into an Integra sink.",
        "Daily care for quartz is warm water and a mild soap. Keep abrasive pads and harsh cleaners such as oven cleaner off it, and put very hot pans on a trivet. Quartz in the Aurora, Nebula, Kosmic, Celestia, Luminara and Solid series carries a lifetime limited warranty, and Eclipse a 10-year limited warranty, on residential installations against manufacturing defects. To order, send us your kitchen plan: our team will help you choose the design, finish and thickness and put you in touch with a fabricator or dealer near you.",
      ],
      specs: [
        {
          label: "Materials",
          value: "Engineered quartz, Eclipse, Ecosurfaces, Exotic, granite",
        },
        { label: "Quartz slab size", value: "347 × 201 cm / 137 × 79 in" },
        {
          label: "Thickness",
          value:
            "Quartz 12, 20, 30 mm; granite confirmed per order, commonly 20 and 30 mm",
        },
        {
          label: "Quartz finishes",
          value: "Polished, Suede, Leathered, Matte",
        },
        {
          label: "Sealing",
          value: "Quartz never; granite pre-sealed, re-seal every 1–2 years",
        },
        {
          label: "Warranty (quartz, residential)",
          value:
            "Lifetime limited on Aurora, Nebula, Kosmic, Celestia, Luminara and Solid; 10-year limited on Eclipse",
        },
      ],
      faqs: [
        {
          question: "Is quartz or granite better for a kitchen countertop?",
          answer:
            "Both perform well under daily cooking. Quartz is non-porous, never needs sealing and keeps the same colour and pattern across every slab, which suits long or matched counters. Granite is natural stone with one-of-a-kind veining and handles hot cookware better than almost any other material, but it is porous and needs re-sealing every one to two years. The choice usually comes down to look and upkeep.",
        },
        {
          question: "What thickness should a kitchen countertop be?",
          answer:
            "A 20 mm slab is the standard for a counter run supported by cabinets. Choose 30 mm where the counter carries an unsupported overhang. If you want a heavier-looking edge without the weight, a 20 mm slab can be mitred at the edge. Pacific quartz comes in 12, 20 and 30 mm; granite thickness is confirmed per order.",
        },
        {
          question: "Does a quartz countertop need sealing?",
          answer:
            "No. Engineered quartz is non-porous, so it never needs sealing or re-polishing. Warm water and a mild soap are the whole daily routine. Avoid abrasive scouring pads and strong alkaline or acidic cleaners, which can dull the polish over time. Granite is different: it is pre-sealed before shipping and should be re-sealed every one to two years.",
        },
        {
          question: "Can I put a hot pan on a quartz countertop?",
          answer:
            "Quartz handles everyday cooking heat, but it is heat-resistant rather than heatproof. Extreme thermal shock, such as a red-hot pan straight off the flame, can cause discolouration. Use a trivet or heat pad for cast iron and oven trays. If you cook with very high heat every day, granite handles direct contact with hot cookware better.",
        },
        {
          question: "Will turmeric stain a quartz countertop?",
          answer:
            "Quartz is non-porous, so turmeric, oil and tea sit on the surface rather than soaking in, and a soft cloth with warm soapy water clears them. Wipe strongly coloured spills promptly: left for a long time, they can leave a tint. A non-abrasive cream cleanser handles stubborn marks.",
        },
        {
          question: "Where can I buy Pacific kitchen countertops?",
          answer:
            "Through our network of fabricators and dealers. Send your kitchen plan through the quote form and our team will help you choose the design, finish and thickness, then put you in touch with a fabricator near you. The Where to Buy page lists dealers across India by city and PIN code.",
        },
      ],
    },
  },
  {
    slug: "kitchen-islands",
    name: APPLICATION_NAMES["kitchen-islands"],
    badge: "Applications · Kitchen",
    title: "The island is the room's one uninterrupted gesture.",
    description:
      "At 347\u00a0×\u00a0201\u00a0cm\u00a0/ 137\u00a0×\u00a079\u00a0in, most islands come out of a single slab — no joint down the middle of the thing everyone gathers around.",
    space: { name: "Kitchens", href: "/spaces/kitchens" },
    sections: [
      {
        eyebrow: "Jumbo format",
        headline: "One slab, no seam.",
        body: "Our super-jumbo format covers the great majority of island layouts in a single piece. Where a seam is unavoidable, book-matching puts the veining to work rather than hiding the join.",
        imageLabel: "Island in quartz",
        ctaLabel: "Explore Quartz",
        ctaHref: "/products/quartz",
        imageUrl: "/projects/ruskin-kitchen-counter.jpg",
      },
      {
        eyebrow: "Waterfall edges",
        headline: "Carry the pattern to the floor.",
        body: "A mitred waterfall turns the island into one continuous piece of stone. Because our pattern runs through the full thickness of the slab, the vein carries around the corner instead of stopping at it.",
        imageLabel: "Waterfall island",
        ctaLabel: "Explore Granites",
        ctaHref: "/products/granites",
        imageUrl: "/demo-rooms/kitchen-02/room.png",
      },
    ],
    collections: [C.quartz, C.eclipse, C.eco, C.granite, C.exotic],
    related: ["kitchen-countertops", "bar-counters", "dining-and-furniture"],
    seo: {
      metaTitle: "Kitchen Island Tops in Quartz & Granite | Pacific Surfaces",
      metaDescription:
        "Kitchen island tops cut from one 347 × 201 cm slab, so there is no joint down the middle. Quartz and granite in 20 and 30 mm, with waterfall ends.",
      intro: [
        "An island is the one surface in a kitchen that everyone gathers around, and the one place a joint down the middle shows most. It is worked on from every side, often carries a hob or sink, and usually has seating tucked under an overhang. That asks for a large slab, the right thickness and a material that keeps its looks under daily use.",
        "Pacific quartz is pressed at 347 × 201 cm / 137 × 79 in, our super-jumbo format, so most islands are cut from a single piece with no seam. Where a seam cannot be avoided, book-matching puts the veining to work rather than hiding the join. Quartz is non-porous and never needs sealing, and because the pattern is engineered, the island can match the counters around it slab for slab. Eclipse and Ecosurfaces suit islands too. Granite is the choice where the island should anchor the room with one-of-a-kind natural veining; it handles hot cookware well and needs re-sealing every one to two years, more often on a heavily used island.",
        "Thickness follows the overhang. Pacific quartz comes in 12, 20 and 30 mm: 20 mm suits a top fully supported by cabinets, and 30 mm is the choice where the top carries an unsupported overhang for seating. Granite thickness is confirmed per order; 30 mm is preferred for islands and bar tops for its more substantial edge. A waterfall end, mitred so the slab runs down to the floor, turns the island into one continuous piece. On Eclipse the design runs through the slab's depth, so it continues across the mitred cut; Eclipse is finished with a mitred edge only.",
        "Quartz finishes are Polished, Suede, Leathered and Matte. Polished reads deepest and wipes clean fastest; a textured finish hides fingerprints and smudges, which is why leathered surfaces are popular on islands. Care is warm water and a mild soap, with a trivet under very hot pans. To order, send us your plan: our team will help with design, thickness and finish, and put you in touch with a fabricator near you.",
      ],
      specs: [
        {
          label: "Single-slab size",
          value: "347 × 201 cm / 137 × 79 in (quartz, super-jumbo)",
        },
        {
          label: "Thickness",
          value:
            "Quartz 12, 20, 30 mm; granite confirmed per order, commonly 20 and 30 mm",
        },
        {
          label: "Materials",
          value: "Engineered quartz, Eclipse, Ecosurfaces, Exotic, granite",
        },
        {
          label: "Waterfall ends",
          value: "Mitred to the floor; Eclipse takes a mitred edge only",
        },
        {
          label: "Quartz finishes",
          value: "Polished, Suede, Leathered, Matte",
        },
        {
          label: "Sealing",
          value: "Quartz never; granite pre-sealed, re-seal every 1–2 years",
        },
      ],
      faqs: [
        {
          question: "What thickness should a kitchen island top be?",
          answer:
            "It depends on the overhang. A top fully supported by cabinets works at 20 mm. Where the island carries an unsupported overhang, typically for seating, choose 30 mm. In granite, 30 mm is the usual choice for islands and bar tops because it gives a more substantial edge. Pacific quartz comes in 12, 20 and 30 mm.",
        },
        {
          question: "Can a kitchen island be made from one slab?",
          answer:
            "In most kitchens, yes. Pacific quartz is pressed at 347 × 201 cm / 137 × 79 in, which covers the great majority of island layouts in a single piece, with no joint down the middle. Where a seam is unavoidable, book-matching lines the veining up across it so the join reads as part of the pattern.",
        },
        {
          question: "What is a waterfall island?",
          answer:
            "A waterfall island has the top continue down one or both ends to the floor, joined at a mitred corner so the stone reads as one folded piece. The same slab is used for the top and the ends, so the colour matches. On Eclipse the design runs through the slab's depth, so it carries on across the mitre.",
        },
        {
          question: "Should a kitchen island match the countertops?",
          answer:
            "It can, or it can contrast. Engineered quartz keeps the same colour and pattern from slab to slab, so an island and the counters around it can come from one design and read as a single surface. Many kitchens use a contrasting island instead, such as a granite island against quartz counters, to make it the focus of the room.",
        },
        {
          question: "Which finish is best for a kitchen island?",
          answer:
            "Polished gives the deepest colour and wipes clean quickest, though it shows fingerprints and water marks sooner. Leathered and suede finishes hide smudges and add texture, which is why leathered surfaces are popular on islands. Matte gives a calm, glare-free surface. The finish changes how the island looks and feels; daily care stays the same.",
        },
      ],
    },
  },
  {
    slug: "backsplashes",
    name: APPLICATION_NAMES["backsplashes"],
    badge: "Applications · Kitchen",
    title: "Stone up the wall, and not a grout line in sight.",
    description:
      "The wall behind the hob takes more splash and heat than anything except the counter itself. Tile it and you are cleaning grout forever.",
    space: { name: "Kitchens", href: "/spaces/kitchens" },
    sections: [
      {
        eyebrow: "Full-height panels",
        headline: "Counter to underside-of-cabinet, in one piece.",
        body: "A full-height backsplash in the same slab as the counter reads as one surface turning a corner. No grout to stain, no joints to scrub, and the veining carries straight up the wall.",
        imageLabel: "Full-height backsplash",
        ctaLabel: "Explore Quartz",
        ctaHref: "/products/quartz",
        imageUrl: "/demo-rooms/kitchen-02/room.png",
      },
      {
        eyebrow: "Thinner is better here",
        headline: "1.2 cm keeps the wall flat.",
        body: "A splashback carries no load, so the thinnest slab is the right one — less depth stolen from the worktop, less weight on the wall fixing, and a cleaner line where panel meets cabinet.",
        imageLabel: "Splashback detail",
        ctaLabel: "Explore Beyond Stone",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/stone-finishes-slider-01.webp",
      },
    ],
    collections: [C.quartz, C.eclipse, C.eco, C.granite, C.beyondFinish],
    related: ["kitchen-countertops", "wall-cladding", "kitchen-islands"],
    seo: {
      metaTitle: "Kitchen Backsplashes in Quartz & Stone | Pacific Surfaces",
      metaDescription:
        "Full-height kitchen backsplashes in quartz, granite and Beyond Stone, in 12 mm panels cut from the same slab as the counter. No grout lines to clean.",
      intro: [
        "The wall behind the hob takes more splash and heat than anything in the kitchen except the counter itself. Tile it and you are cleaning grout for as long as you own the kitchen. A stone backsplash replaces the grid of tiles with a few large panels, and the grout lines go with it.",
        "The cleanest version is a full-height backsplash, from the counter to the underside of the wall cabinets, cut from the same slab as the countertop. It reads as one surface turning a corner: no grout to stain, no joints to scrub, and the veining carries straight up the wall. Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, so most backsplash runs need very few joints. Quartz is non-porous, so oil and turmeric splashes wipe off and the wall never needs sealing. Eclipse and Ecosurfaces work the same way. Granite gives a natural-stone wall and should be re-sealed every one to two years. Beyond Stone panels bring stone character to the wall without the weight or thickness of a full slab.",
        "A backsplash carries no load, so the thinnest slab is usually the right one. At 12 mm it takes less depth from the worktop, puts less weight on the wall fixing and leaves a cleaner line where panel meets cabinet. Pacific quartz also comes in 20 and 30 mm where a project calls for it. Quartz finishes are Polished, Suede, Leathered and Matte, and mixing finishes, such as a polished countertop with a honed or matte backsplash, is a popular choice. Polished wipes cleanest behind a hob; textured finishes hide marks longer but hold a little more residue.",
        "Care is the same as the counter: warm water and a mild soap for quartz, a pH-neutral stone cleaner for granite, and no abrasive pads. To order, send us your kitchen plan with the countertop. Our team will help you choose the design, finish and thickness, and put you in touch with a fabricator near you who will template the wall and cut the panels to fit sockets and windows.",
      ],
      specs: [
        {
          label: "Recommended thickness",
          value: "12 mm; quartz also in 20 and 30 mm",
        },
        {
          label: "Panel size",
          value: "Cut from slabs of 347 × 201 cm / 137 × 79 in (quartz)",
        },
        {
          label: "Materials",
          value:
            "Engineered quartz, Eclipse, Ecosurfaces, granite, Beyond Stone",
        },
        {
          label: "Quartz finishes",
          value: "Polished, Suede, Leathered, Matte",
        },
        {
          label: "Joints",
          value: "No grout; full-height panels cut to your template",
        },
        {
          label: "Sealing",
          value: "Quartz never; granite pre-sealed, re-seal every 1–2 years",
        },
      ],
      faqs: [
        {
          question: "What thickness should a stone backsplash be?",
          answer:
            "Usually 12 mm. A backsplash carries no load, so the thinnest slab is the right one: it takes less depth from the worktop, puts less weight on the wall fixing and gives a neater line where it meets the cabinets. Pacific quartz is also made in 20 and 30 mm if a design needs a thicker panel.",
        },
        {
          question: "Is a quartz backsplash better than tiles?",
          answer:
            "For most kitchens, yes. A tiled backsplash has a grout line every few centimetres, and grout stains and needs scrubbing. A quartz backsplash is a few large panels with almost no joints, and the surface is non-porous, so oil and spice splashes wipe off. It also never needs sealing.",
        },
        {
          question: "Can quartz be used behind a hob?",
          answer:
            "Yes, it is one of the most common places for a quartz backsplash, and it handles everyday cooking heat. Quartz is heat-resistant rather than heatproof, though: direct flame or extreme heat can cause discolouration. Follow the hob maker's guidance on clearance to the wall. Where the wall takes sustained high heat, granite handles direct heat better.",
        },
        {
          question: "Can the backsplash match the countertop?",
          answer:
            "Yes. Cut the backsplash from the same slab as the counter and the two read as one surface turning a corner, with the veining running straight up the wall. Engineered quartz keeps its colour and pattern from slab to slab, so a long kitchen matches end to end. You can also pick a contrasting design or finish.",
        },
        {
          question: "Does a stone backsplash need sealing?",
          answer:
            "Not in quartz, Eclipse or Ecosurfaces: they are non-porous and never need sealing. Granite is porous; it is pre-sealed before shipping and should be re-sealed every one to two years, more often behind a busy hob. Clean either with warm water and a mild or pH-neutral soap, and keep abrasive pads off the surface.",
        },
      ],
    },
  },
  {
    slug: "outdoor-kitchens",
    name: APPLICATION_NAMES["outdoor-kitchens"],
    badge: "Applications · Outdoor",
    title: "A counter that lives outside all year.",
    description:
      "Sun, monsoon, and the temperature swing between them. Outdoors is the hardest test a surface faces.",
    space: { name: "Outdoor & Wet Areas", href: "/spaces/outdoor" },
    sections: [
      {
        eyebrow: "Granite outdoors",
        headline: "Quarried for weather.",
        body: "Natural granite is the surface we specify outdoors: UV-stable, freeze-thaw tolerant, and unbothered by standing water. Its colour will not shift over a decade of direct sun the way a pigmented surface can.",
        imageLabel: "Outdoor counter",
        ctaLabel: "Explore Granites",
        ctaHref: "/products/granites",
        imageUrl: "/demo-rooms/kitchen-03/room.png",
      },
      {
        eyebrow: "Finish matters more here",
        headline: "Texture where things get wet.",
        body: "A polish is beautiful and slippery. Leathered or brushed finishes hold grip when the counter is wet and hide the water marks that outdoor surfaces collect daily.",
        imageLabel: "Textured finish",
        ctaLabel: "Explore finishes",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/stone-finishes-slider-01.webp",
      },
    ],
    collections: [C.granite, C.beyondFinish],
    related: ["kitchen-countertops", "flooring", "bar-counters"],
    seo: {
      metaTitle: "Outdoor Kitchen Countertops in Granite | Pacific Surfaces",
      metaDescription:
        "Granite outdoor kitchen countertops that stand up to sun and monsoon. Why quartz stays indoors, which finishes grip when wet, and how to care for them.",
      intro: [
        "An outdoor kitchen faces sun, monsoon rain and the temperature swing between them, every day of the year. It is the hardest test a surface can be given, and it rules out materials that do perfectly well indoors.",
        "Natural granite is the surface we specify outdoors, along with the natural stone of our Beyond Stone range. Granite is UV-stable, tolerates freeze and thaw, and is unbothered by standing water, and its colour will not shift over years of direct sun the way a pigmented surface can. It also handles hot cookware better than almost any other countertop material, which matters next to a grill. Engineered quartz, Eclipse and Ecosurfaces are not offered outdoors. They are resin-bound: UV degrades the resin and yellows the surface, and thermal movement can crack it. That is why every Pacific outdoor counter is natural stone.",
        "Finish matters more outdoors than in. A polish is beautiful and slippery when wet. Leathered, brushed or flamed finishes hold grip when the counter is wet and hide the water marks an outdoor surface collects daily, so they are the usual choice for an open-air kitchen. Granite thickness is confirmed per order, commonly 20 or 30 mm; 30 mm gives a more substantial edge. The same granite can carry on to the floor: our Landscape Edition covers patios, pool surrounds, paths and steps in eight granites, so an outdoor kitchen and the terrace around it can share one stone.",
        "Granite is porous, so we pre-seal every slab before shipping. Re-seal every one to two years depending on use and finish. Clean with water and a pH-neutral soap or stone-safe cleaner, use a soft brush on textured finishes, and keep acidic cleaners such as vinegar or lemon off the stone, since they wear down the sealer. To plan an outdoor kitchen, send us the layout through the quote form: our team will help choose the granite and finish and put you in touch with a dealer near you.",
      ],
      specs: [
        { label: "Materials", value: "Granite; Beyond Stone natural stone" },
        {
          label: "Not offered outdoors",
          value: "Engineered quartz, Eclipse, Ecosurfaces (resin-bound)",
        },
        {
          label: "Recommended finishes",
          value: "Leathered, brushed or flamed, for grip when wet",
        },
        {
          label: "Thickness",
          value: "Confirmed per order, commonly 20 and 30 mm",
        },
        {
          label: "Weather",
          value:
            "UV-stable, freeze-thaw tolerant, unaffected by standing water",
        },
        {
          label: "Sealing",
          value: "Pre-sealed before shipping; re-seal every 1–2 years",
        },
      ],
      faqs: [
        {
          question: "Can quartz be used for an outdoor kitchen?",
          answer:
            "No. Engineered quartz is bound with resin, and UV light degrades that resin and yellows the surface over time, while daily thermal movement outdoors can crack it. We do not offer quartz, Eclipse or Ecosurfaces for any outdoor surface. Outdoor counters are specified in granite or the natural stone of our Beyond Stone range.",
        },
        {
          question:
            "What is the best countertop material for an outdoor kitchen?",
          answer:
            "Natural granite. It is UV-stable, so its colour holds in direct sun; it tolerates freeze and thaw; and standing rainwater does not harm it. It also handles hot cookware better than almost any other countertop material. Choose a textured finish such as leathered, brushed or flamed for grip when the counter is wet.",
        },
        {
          question: "Does granite fade in the sun?",
          answer:
            "No. Granite is natural stone with its colour in the minerals themselves, so it is UV-stable and its colour will not shift over years of direct sun the way a pigmented, resin-bound surface can. That is the main reason granite is the material we specify for outdoor kitchens.",
        },
        {
          question: "Which finish is best for an outdoor countertop?",
          answer:
            "A textured one. Polished granite looks rich but becomes slippery when wet and shows every water mark. Leathered, brushed and flamed finishes keep grip in the rain and hide the water spots an outdoor counter collects. Clean textured finishes with a soft brush and a pH-neutral cleaner.",
        },
        {
          question: "Does an outdoor granite countertop need sealing?",
          answer:
            "Yes. Granite is naturally porous, so we pre-seal every slab before shipping, and it should be re-sealed every one to two years depending on use and finish. A sealed counter resists oil, wine and citrus for the time it takes to wipe them up. Avoid acidic cleaners, which wear down the sealer.",
        },
      ],
    },
  },
  {
    slug: "bathroom-vanity-tops",
    name: APPLICATION_NAMES["bathroom-vanity-tops"],
    badge: "Applications · Bath",
    title: "Quartz vanity tops, cut to your basin.",
    description:
      "Engineered quartz vanity tops and integrated basins, made to size in 36, 48, 60 and 72 inch lengths. Non-porous, stain-resistant, and finished to the wall.",
    space: { name: "Bathrooms", href: "/spaces/bathrooms" },
    sections: [
      {
        eyebrow: "Vanity collection",
        headline: "Cut to the basin, finished to the wall.",
        body: "Vanity tops are fabricated to your basin and tap layout, with the splash upstand in the same slab. Non-porous throughout, so cosmetics and hard-water marks wipe off instead of settling in.",
        imageLabel: "Vanity top",
        ctaLabel: "Explore Vanity",
        ctaHref: "/products/vanity",
        imageUrl: "/images/spaces/bathrooms.jpg",
      },
      {
        eyebrow: "Hygiene",
        headline: "Nothing for bacteria to hold on to.",
        body: "Zero porosity means no absorption of moisture and nowhere for bacteria to sit. Certified food-contact safe, which is a higher bar than a bathroom will ever ask of it.",
        imageLabel: "Vanity detail",
        ctaLabel: "See all colours",
        ctaHref: "/products",
        imageUrl: "/demo-rooms/bathroom-02/room.png",
      },
    ],
    collections: [C.vanity, C.quartz, C.eclipse, C.eco, C.granite],
    related: ["washbasins", "shower-walls-and-trays", "wall-cladding"],
    seo: {
      metaTitle: "Quartz Vanity Tops & Integrated Basins | Pacific Surfaces",
      metaDescription:
        'Quartz vanity tops made to size in 30" to 72" lengths, with integrated basins. Stain-resistant, 125+ designs. Order online, no payment taken.',
      intro: [
        "A vanity top is the hardest-working surface in an Indian bathroom. It meets water every morning, then soap, toothpaste, hair oil, cosmetics and hard-water salts — and unlike a kitchen counter, it rarely gets wiped down after each use.",
        "Pacific vanity tops are cut from engineered quartz: non-porous, so nothing soaks in, and stain-resistant to everything a bathroom throws at them. Natural marble stains on all four of those; quartz does not. Each top is fabricated to your basin and tap layout, with the splash upstand cut from the same slab so the joint disappears.",
        "Choose from 125+ designs, in standard lengths from 30 to 72 inches or cut to a size of your own. Basins can be integrated — carved from the same piece — so there is no rim, no silicone seal and nothing to fail in year three.",
      ],
      specs: [
        {
          label: "Available lengths",
          value: '30", 36", 42", 48", 60", 72" — or custom',
        },
        { label: "Available depths", value: '20", 22", 24" — or custom' },
        {
          label: "Basin options",
          value: "Integrated single or double, or cut for a counter-top basin",
        },
        { label: "Finishes", value: "Polished, Suede, Leathered, Matte" },
        {
          label: "Material",
          value:
            "Engineered quartz, non-porous; Ecosurfaces are low crystalline silica surfaces",
        },
        {
          label: "Certification",
          value: "NSF/ANSI 51, CE, ISO 9001:2015",
        },
      ],
      faqs: [
        {
          question:
            "What is the best material for a bathroom vanity top in India?",
          answer:
            "Engineered quartz, for most bathrooms. It is non-porous, so water, cosmetics and hard-water salts sit on the surface rather than soaking in, and it needs no sealing — unlike marble, which stains from soap and toothpaste, or granite, which needs periodic sealing. Quartz also comes in consistent colours, so a long double vanity matches end to end.",
        },
        {
          question: "What size vanity top do I need?",
          answer:
            'Pacific vanity tops come in standard lengths from 30" to 72", and depths of 20", 22" and 24". A single-basin vanity usually sits at 36" to 48"; a double-basin vanity needs at least 60". Any non-standard size is cut to your template at no design premium.',
        },
        {
          question: "Can the basin be part of the vanity top?",
          answer:
            "Yes. Our Integra basins are fabricated from the same slab as the top, so the surface runs from the counter down into the bowl as one continuous piece. There is no metal rim, no silicone bead and no lip where dirt collects — and nothing to fail and start leaking later.",
        },
        {
          question: "How much does a quartz vanity top cost?",
          answer:
            "Price depends on the design, the size and the fabrication — cut-outs, edge profile and upstand all count. We do not take payment online: add what you need to the cart, place the order, and our team confirms quantities, freight and price before anything ships.",
        },
        {
          question: "Does a quartz vanity top stain?",
          answer:
            "Its low porosity makes it highly resistant to the things a bathroom produces — cosmetics, hair dye, toothpaste and hard-water marks all wipe off. It is certified food-contact safe to NSF/ANSI 51, a higher bar than a bathroom will ever ask of it.",
        },
        {
          question: "Which finish should I choose for a vanity top?",
          answer:
            "Polished for depth and easy cleaning; honed or matte for a calm, glare-free surface; suede or leathered where you want texture and fewer visible water marks. All four carry the same stain and scratch resistance — the finish changes how the colour reads and how the top feels, not how it performs.",
        },
      ],
    },
  },
  {
    slug: "shower-walls-and-trays",
    name: APPLICATION_NAMES["shower-walls-and-trays"],
    badge: "Applications · Bath",
    title: "The wet room, without the tile grid.",
    description:
      "Large-format panels replace two hundred tiles and every grout line between them.",
    space: { name: "Bathrooms", href: "/spaces/bathrooms" },
    sections: [
      {
        eyebrow: "Wall panels",
        headline: "Three panels instead of a tiled wall.",
        body: "A shower enclosure lined in full-height slabs has joints you can count on one hand. Nothing to re-grout, nothing to discolour, and the pattern runs unbroken from floor to ceiling.",
        imageLabel: "Shower enclosure",
        ctaLabel: "Explore Beyond Stone",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/demo-rooms/bathroom-03/room.png",
      },
      {
        eyebrow: "Trays",
        headline: "Falls cut into the stone itself.",
        body: "A tray is machined from a single slab with the drainage fall worked into the surface. One piece, one material, and the same finish as the walls around it.",
        imageLabel: "Shower tray",
        ctaLabel: "Explore Integra",
        ctaHref: "/products/integra",
        imageUrl: "/demo-rooms/wc-03/room.png",
      },
    ],
    collections: [C.quartz, C.eco, C.granite, C.beyondFinish],
    related: ["bathroom-vanity-tops", "washbasins", "flooring"],
    seo: {
      metaTitle: "Shower Wall Panels & Shower Trays | Pacific Surfaces",
      metaDescription:
        "Shower wall panels and one-piece shower trays in quartz, granite and Beyond Stone. Full-height 347 × 201 cm slabs, few joints and no grout to clean.",
      intro: [
        "A tiled shower is a grid of grout lines, and grout is where mould, soap scum and discolouration settle. Large-format stone panels replace hundreds of tiles and nearly every joint between them, so a shower enclosure can be lined with joints you can count on one hand.",
        "Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, large enough for a shower wall to go up floor to ceiling with very few joints and the pattern running unbroken. Quartz is non-porous: water, soap and shampoo stay on the surface, where a wipe takes them off, and it never needs sealing. Ecosurfaces, our low crystalline silica surfaces, suit shower walls in the same way. Where natural stone is wanted, granite and the Beyond Stone range give a stone wall; granite is pre-sealed before shipping and should be re-sealed every one to two years.",
        "A shower tray is cut from a single piece to the shower opening, in standard or bespoke sizes, with the drainage fall worked into the surface itself. One piece, one material, no tile grid to clean, and the same design as the walls around it, so the tray and the walls read as one. The same design can carry on to the vanity top and the washbasin. Finish is the main choice for a tray: a polish belongs in dry rooms, and for wet areas a honed, leathered or brushed finish gives grip that a polish cannot. Pacific quartz comes in 12, 20 and 30 mm, and quartz finishes are Polished, Suede, Leathered and Matte; our team will advise on the thickness and finish for your walls and tray.",
        "Daily care is a rinse and a wipe with warm water and a mild soap; a soft brush helps on textured finishes. Avoid abrasive pads, and keep acidic cleaners off granite. To plan a shower, send us your bathroom plan through the quote form. Our team will help choose the design, finish and thickness and put you in touch with a fabricator near you. For hotels, the bathrooms of the Pacific Hospitality Collection repeat one specification room after room.",
      ],
      specs: [
        {
          label: "Wall panels",
          value:
            "Full height, from slabs of 347 × 201 cm / 137 × 79 in (quartz)",
        },
        {
          label: "Shower trays",
          value:
            "One piece, standard or bespoke, with the fall cut into the surface",
        },
        {
          label: "Materials",
          value: "Engineered quartz, Ecosurfaces, granite, Beyond Stone",
        },
        { label: "Quartz thickness", value: "12, 20, 30 mm" },
        {
          label: "Finishes",
          value:
            "Quartz: Polished, Suede, Leathered, Matte; textured finishes advised for trays",
        },
        {
          label: "Sealing",
          value: "Quartz never; granite pre-sealed, re-seal every 1–2 years",
        },
      ],
      faqs: [
        {
          question: "Can quartz be used for shower walls?",
          answer:
            "Yes. Engineered quartz is non-porous, so water, soap and shampoo stay on the surface and wipe off, and it never needs sealing. Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, so a shower wall can go up floor to ceiling with very few joints and the pattern unbroken.",
        },
        {
          question: "Are stone shower panels better than tiles?",
          answer:
            "They are far easier to keep clean. A tiled shower has a grout line every few centimetres, and grout is where mould and discolouration take hold. Full-height panels replace that grid with a handful of joints, so there is nothing to re-grout and nothing to scrub out of the lines. A quartz panel also never needs sealing.",
        },
        {
          question: "What is a one-piece shower tray?",
          answer:
            "A shower tray cut from a single piece of stone to the size of the shower opening, standard or bespoke, with the drainage fall worked into the surface itself. Because there are no tiles, there is no grout to clean, and the tray can be in the same design as the shower walls so the two read as one.",
        },
        {
          question: "Is a stone shower tray slippery?",
          answer:
            "That depends on the finish. A polished surface belongs in dry areas. For a shower tray, a honed, leathered or brushed finish gives grip that a polish cannot, so a textured finish is the usual choice underfoot. Our team will advise on the right finish for your tray when you send your bathroom plan.",
        },
        {
          question: "Do stone shower walls need sealing?",
          answer:
            "Not in quartz or Ecosurfaces: they are non-porous and never need sealing. Granite is porous; it is pre-sealed before shipping and should be re-sealed every one to two years. For daily care, rinse and wipe with warm water and a mild soap, and keep abrasive pads and acidic cleaners off the surface.",
        },
        {
          question: "Can the shower match the vanity top?",
          answer:
            "Yes. The same design can run across the shower walls, the tray, the vanity top and the washbasin, so the bathroom reads as one surface. Engineered quartz keeps its colour and pattern from slab to slab, which makes matching across several pieces straightforward.",
        },
      ],
    },
  },
  {
    slug: "washbasins",
    name: APPLICATION_NAMES["washbasins"],
    badge: "Applications · Bath",
    title: "A basin with no rim, no seal, no seam.",
    description:
      "Integra fabricates the basin from the same slab as the top it sits in. One material, straight through.",
    space: { name: "Bathrooms", href: "/spaces/bathrooms" },
    sections: [
      {
        eyebrow: "Integra",
        headline: "The basin is the counter.",
        body: "No metal rim, no silicone bead, no lip where dirt collects. The surface runs from the counter down into the bowl as one continuous piece — which is also why there is nothing to fail and start leaking in year three.",
        imageLabel: "Integra basin",
        ctaLabel: "Explore Integra",
        ctaHref: "/products/integra",
        imageUrl: "/demo-rooms/wc-02/room.png",
      },
      {
        eyebrow: "Kitchen sinks too",
        headline: "The same idea, taking heavier use.",
        body: "The same fabrication makes a kitchen sink from your worktop slab. Heat and impact resistance are properties of the material, so the bowl is as tough as the counter it came from.",
        imageLabel: "Integrated sink",
        ctaLabel: "Explore Quartz",
        ctaHref: "/products/quartz",
        imageUrl: "/demo-rooms/pacific-kitchen-01/room.jpg",
      },
    ],
    collections: [C.integra, C.vanity],
    related: [
      "bathroom-vanity-tops",
      "kitchen-countertops",
      "shower-walls-and-trays",
    ],
    seo: {
      metaTitle: "Quartz Washbasins & Integrated Sinks | Pacific Surfaces",
      metaDescription:
        "Quartz washbasins and integrated sinks fabricated into the top, with no rim and no silicone seal. Single or double bowls, standard sizes or made to order.",
      intro: [
        "Most washbasins are a separate bowl set into or onto a counter, with a rim or a bead of silicone where the two meet. That joint is where dirt collects, where the silicone discolours, and where, a few years in, water starts to find its way through.",
        "Pacific Integra basins remove the joint. The basin is fabricated in the same engineered quartz as the top it sits in, so the surface runs from the counter down into the bowl as one continuous piece: no metal rim, no silicone bead, no lip where dirt collects, and nothing to fail and start leaking later. Paired with a top from the Vanity collection, which is sized to standard and bespoke vanity widths and finished to take an Integra basin, the whole vanity reads as one piece of stone. The same fabrication makes a kitchen sink from your worktop slab.",
        "Integra comes in single-bowl, double-bowl and butler or farmhouse formats. Integrated quartz sinks in our store are offered in lengths of 24, 36, 48 and 60 inches and widths of 18, 20 and 22 inches, or cut to a size of your own, in Polished, Suede, Leathered or Matte. Vanity tops to take them come in lengths from 30 to 72 inches. Because the basin is quartz, it is non-porous like the top: toothpaste, soap and hard-water marks stay on the surface and wipe off, and it never needs sealing.",
        "Care is warm water and a mild soap, with a stone-safe limescale remover for mineral build-up. Wipe off hair dye, nail polish and acetone-based removers as soon as they land, and avoid abrasive pads and bleach left to soak. Installation should be done by a qualified fabricator. You can order integrated sinks and vanity tops online: add what you need to the cart and place the order. No payment is taken online; our team confirms quantities, freight and price before anything ships.",
      ],
      specs: [
        {
          label: "Material",
          value: "Engineered quartz, the same body as the top",
        },
        {
          label: "Formats",
          value: "Single bowl, double bowl, butler or farmhouse",
        },
        {
          label: "Integrated sink sizes",
          value: 'Lengths 24", 36", 48", 60"; widths 18", 20", 22" — or custom',
        },
        { label: "Finishes", value: "Polished, Suede, Leathered, Matte" },
        {
          label: "Joint",
          value: "No metal rim, no silicone bead between basin and top",
        },
        { label: "Sealing", value: "Never needed; non-porous" },
      ],
      faqs: [
        {
          question: "What is an integrated washbasin?",
          answer:
            "A basin fabricated in the same material as the counter it sits in, so the top runs down into the bowl as one continuous surface. Pacific Integra basins are made in the same engineered quartz as the top: there is no metal rim, no silicone bead and no lip where dirt collects, and nothing to fail and leak later.",
        },
        {
          question: "Does a quartz washbasin stain?",
          answer:
            "Quartz is non-porous, so toothpaste, soap and hard-water marks sit on the surface and wipe off with warm water and a mild soap. Some personal-care products are harder on the surface: wipe off hair dye, nail polish and acetone-based removers straight away, as extended contact with strongly pigmented liquids can leave a tint.",
        },
        {
          question: "What sizes do integrated quartz sinks come in?",
          answer:
            "Our integrated quartz sinks are offered in lengths of 24, 36, 48 and 60 inches and widths of 18, 20 and 22 inches, or cut to a size of your own. Formats include single bowl, double bowl, and butler or farmhouse. Vanity tops to take them run from 30 to 72 inches long.",
        },
        {
          question: "Can I have an integrated kitchen sink too?",
          answer:
            "Yes. The same fabrication makes a kitchen sink from your worktop slab, so the counter runs into the bowl with no rim or seal, in the same design as the rest of the kitchen. Send us your kitchen plan and our team will help you specify it and find a fabricator near you.",
        },
        {
          question: "How do I clean a quartz washbasin?",
          answer:
            "Warm water and a mild soap every day. For limescale around the tap, use a stone-safe limescale remover. Avoid abrasive scouring pads, harsh acid cleaners and bleach left to soak. The basin needs no sealing, and because there is no silicone joint, there is no bead to discolour or replace.",
        },
        {
          question: "How do I order a washbasin and what does it cost?",
          answer:
            "Price depends on the design, size and fabrication, so it is confirmed per order. Add the integrated sink or vanity top you need to the cart and place the order; no payment is taken online. Our team then confirms quantities, freight and price with you before anything ships.",
        },
      ],
    },
  },
  {
    slug: "wall-cladding",
    name: APPLICATION_NAMES["wall-cladding"],
    badge: "Applications · Architecture",
    title: "Clad a feature wall in one piece of stone.",
    description:
      "At 347\u00a0×\u00a0201\u00a0cm\u00a0/ 137\u00a0×\u00a079\u00a0in, an entire wall can be a single uninterrupted surface. Never tile a feature wall again.",
    space: { name: "Architecture", href: "/spaces/architecture" },
    sections: [
      {
        eyebrow: "Interior cladding",
        headline: "One slab, wall height.",
        body: "Our format is among the largest engineered stone available in India — large enough that most feature walls are a single piece. Where two meet, book-matching makes the join the point rather than the problem.",
        imageLabel: "Clad feature wall",
        ctaLabel: "Explore Beyond Stone",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/demo-rooms/wall-cladding-01/room.png",
      },
      {
        eyebrow: "Weight",
        headline: "1.2 cm, because the wall has to hold it.",
        body: "Cladding carries no load but must be carried. The thinnest slab keeps the fixing detail simple and the dead load low — which matters as much on a drywall partition as on a structural wall.",
        imageLabel: "Cladding detail",
        ctaLabel: "See all colours",
        ctaHref: "/products",
        imageUrl: "/images/spaces/architecture.png",
      },
    ],
    collections: [
      C.quartz,
      C.eclipse,
      C.granite,
      C.beyondFinish,
      C.semiPrecious,
      C.translucent,
    ],
    related: ["facades", "backsplashes", "fireplace-surrounds"],
    seo: {
      metaTitle: "Stone Wall Cladding in Quartz & Granite | Pacific Surfaces",
      metaDescription:
        "Interior wall cladding in quartz, granite and Beyond Stone, from slabs of 347 × 201 cm, so most feature walls are one piece. 12 mm keeps the load low.",
      intro: [
        "Cladding is the one stone surface that carries nothing but must itself be carried. It sits at eye level, is seen from across the room and is touched far less than a counter, so the choice comes down to how the wall should read, how much weight it can take, and whether it is inside or out.",
        "For interior walls, engineered quartz is the usual specification. It is non-porous and never needs sealing, so a clad wall in a bathroom, a lobby or behind a bed stays as it was installed with no more than a wipe. Because quartz is engineered, colour and pattern match from slab to slab, and Eclipse, our inlayered design series, carries its pattern through the slab so a mitred corner continues the design. Granite and Beyond Stone suit walls where natural character is wanted, and they are the only choice where cladding continues outside: quartz is resin-bound, and UV and thermal movement rule it out of exterior walls. For a wall that should glow, Semi-Precious and Translucent surfaces can be lit from behind.",
        "Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, among the largest engineered stone available in India and large enough that most feature walls are a single uninterrupted piece. Where two slabs meet, book-matching makes the joint the centreline of the wall rather than an interruption. Quartz comes in 12, 20 and 30 mm; for cladding we specify 12 mm, because the thinnest slab keeps the dead load low and the fixing detail simple, which matters on a drywall partition as much as on a structural wall. Finishes run from polished to honed, leathered and suede, depending on the design, so the same colour can catch the light or stay quiet.",
        "Care is light. Quartz needs only warm water and mild soap. Granite is pre-sealed before it ships and should be resealed every one to two years depending on use. Colours on screen are indicative, so approve a physical sample before ordering. Send us the wall elevation through the quote form and our team will confirm the material, thickness and finish, and put you in touch with a dealer near you.",
      ],
      specs: [
        {
          label: "Collections",
          value:
            "Quartz, Eclipse, Granites, Beyond Stone, Semi-Precious, Translucent",
        },
        { label: "Quartz slab size", value: "347 × 201 cm / 137 × 79 in" },
        {
          label: "Thickness",
          value: "12 mm for cladding; quartz also in 20 and 30 mm",
        },
        {
          label: "Finishes",
          value: "Polished, honed, leathered, suede — depending on the design",
        },
        {
          label: "Exterior walls",
          value: "Granite and Beyond Stone only; quartz is for interiors",
        },
        { label: "Quality", value: "Made in India under ISO 9001:2015" },
      ],
      faqs: [
        {
          question: "Can quartz be used for wall cladding?",
          answer:
            "Yes, indoors. Engineered quartz suits interior walls well: it is non-porous, never needs sealing, and is consistent from slab to slab, so a large wall matches end to end. It is not for exterior walls. Quartz is bound with resin, and outdoors UV yellows the resin while thermal movement can crack it. For cladding that faces the weather, specify granite or Beyond Stone instead.",
        },
        {
          question: "What thickness is best for stone wall cladding?",
          answer:
            "For interior cladding we specify 12 mm. Cladding carries no load, but the wall has to carry the cladding, and the thinnest slab keeps both the weight and the fixing detail down — on a drywall partition as much as on a structural wall. Quartz is also made in 20 and 30 mm where the design calls for a heavier edge.",
        },
        {
          question: "Can a whole feature wall be clad in one slab?",
          answer:
            "Often, yes. Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, among the largest engineered stone available in India, so most feature walls can be covered by a single piece with no joint at all. Larger walls use two or more slabs, book-matched so the joint becomes the centreline of the composition rather than a break in it.",
        },
        {
          question: "Is granite or quartz better for wall cladding?",
          answer:
            "Indoors, either works. Quartz gives consistent colour across many slabs and never needs sealing; granite gives one-of-a-kind natural pattern and should be resealed every one to two years depending on use. Outdoors, granite and Beyond Stone are the only options we offer, because resin-bound quartz is not suited to UV and thermal movement.",
        },
        {
          question: "Can a stone feature wall be backlit?",
          answer:
            "Yes, with Semi-Precious or Translucent surfaces. Lit from behind, veining and crystal structure that read as pattern in daylight read as depth instead. Even light needs an LED plane set back from the stone rather than fixed to it, and a thinner slab than you would use elsewhere, so bring us in at detail design, before the joinery is made.",
        },
        {
          question: "How do I clean a quartz or granite wall?",
          answer:
            "Warm water and a mild, pH-neutral soap on a soft cloth is all either material needs. Avoid abrasive scouring pads and harsh alkaline or acidic chemicals, which can dull a polish over time. Quartz never needs sealing. Granite is pre-sealed before it ships; reseal it every one to two years depending on use.",
        },
      ],
    },
  },
  {
    slug: "facades",
    name: APPLICATION_NAMES["facades"],
    badge: "Applications · Architecture",
    title: "The face of the building, in stone that stays.",
    description:
      "A facade is judged in year fifteen, not on handover day. Ours is specified for weather, UV and pollution.",
    space: { name: "Architecture", href: "/spaces/architecture" },
    sections: [
      {
        eyebrow: "Ventilated facades",
        headline: "Engineered for the outside of the building.",
        body: "Low porosity means the panel does not take on water and the freeze-thaw cycle has nothing to work with. Colour holds under direct UV, and pollution washes off a non-porous face rather than staining it.",
        imageLabel: "Ventilated facade",
        ctaLabel: "Explore Beyond Stone",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/images/products/facades.png",
      },
      {
        eyebrow: "Specification",
        headline: "Conformity and quality, certified.",
        body: "CE marked for EU conformity, made under an ISO 9001:2015 quality system. The paperwork a facade consultant will ask for exists before they ask.",
        imageLabel: "Facade detail",
        ctaLabel: "Technical resources",
        ctaHref: "/resources",
        imageUrl: "/images/spaces/architecture.png",
      },
    ],
    collections: [C.granite, C.beyondFinish],
    related: ["wall-cladding", "flooring", "hospitality-interiors"],
    seo: {
      metaTitle: "Granite Facade Cladding & Stone Panels | Pacific Surfaces",
      metaDescription:
        "Facade cladding in natural granite and Beyond Stone panels, from polished to flamed. CE marked, made in India under ISO 9001:2015. No quartz outdoors.",
      intro: [
        "A facade is judged in year fifteen, not on handover day. It takes direct sun, monsoon rain, heat, dust and traffic pollution every day, and unlike an interior wall it cannot simply be wiped down when it starts to look tired. The material has to hold its colour and its face without help.",
        "That is why Pacific specifies only natural stone for the outside of a building: granite and the Beyond Stone range. Engineered quartz is bound with resin; UV degrades the resin and yellows the surface, and thermal movement can crack it, so we do not offer quartz for facades at all. Granite formed as molten rock cooled slowly deep underground, and its geological durability outlasts engineered alternatives on an exterior wall. Beyond Stone is our large-format architectural range: panels that bring real stone character to facades and feature areas without the weight or thickness of full slabs, in dimensions large enough to read as a single plane.",
        "Finish matters more outside than in. Beyond Stone is available polished, honed, leathered, brushed, flamed and sandblasted, depending on the stone. A polish pushes colour and vein depth hardest; a flamed face is thermally shocked to a rugged texture built for facades that face real weather, and a sandblasted face gives an even, matte grain that is unfussy about upkeep. Panels come in exterior thicknesses with fixings matched to the substrate, and joints are kept to a minimum through book-matching and continuous-fall installation patterns.",
        "The paperwork exists before a facade consultant asks for it: the facade range is CE marked for EU conformity and made in India under an ISO 9001:2015 quality system, and Pacific ships to more than 45 countries. Every granite slab is pre-sealed before it leaves the factory. Facades are specified project by project, so send us the elevations and fixing approach through the quote form. Our specification team will advise on stone, finish and samples, and put you in touch with a dealer near you.",
      ],
      specs: [
        {
          label: "Materials",
          value:
            "Granites and Beyond Stone only — no engineered quartz outdoors",
        },
        {
          label: "Finishes",
          value:
            "Polished, honed, leathered, brushed, flamed, sandblasted — by stone",
        },
        {
          label: "Fixing",
          value:
            "Exterior thicknesses with substrate-matched fixings; adhered cladding indoors",
        },
        {
          label: "Joint detailing",
          value: "Book-matching and continuous-fall patterns",
        },
        {
          label: "Conformity",
          value: "CE marked; ISO 9001:2015 quality system",
        },
        { label: "Origin", value: "Made in India, shipped to 45+ countries" },
      ],
      faqs: [
        {
          question: "Can quartz be used on an exterior facade?",
          answer:
            "No. Engineered quartz is bound with polymer resin, and outdoors UV degrades the resin and yellows the surface while thermal movement can crack it. That is why we offer quartz for interiors only and route every facade to natural stone. For the outside of a building, specify granite or a panel from the Beyond Stone range.",
        },
        {
          question: "What is the best stone for exterior wall cladding?",
          answer:
            "Granite. It is a natural igneous stone, heat-, scratch- and stain-resistant when sealed, and its geological durability outlasts engineered alternatives outdoors. Low porosity means a panel takes on little water, and pollution washes off its face rather than staining it. Beyond Stone panels bring the same natural character in a large, lighter format for whole elevations.",
        },
        {
          question: "Which finish should I choose for a stone facade?",
          answer:
            "It depends on the look and the exposure. Polished pushes colour and veining hardest. Flamed is thermally shocked to a rugged surface built for facades that face real weather. Sandblasted gives an even, matte grain that is unfussy about upkeep, and brushed raises a fine, tactile grain. Our specification team will advise on the finish for your elevation.",
        },
        {
          question: "What is Beyond Stone?",
          answer:
            "Beyond Stone is Pacific's architectural range: large-format panels that bring authentic stone character to facades, walls and feature areas without the weight or thickness of full slabs. Panels are sized to read as a single uninterrupted plane, supplied in exterior thicknesses with substrate-matched fixings, or as adhered cladding for interior walls, in a library of finishes from polished to flamed.",
        },
        {
          question: "Does a granite facade need sealing?",
          answer:
            "Granite is naturally porous and benefits from sealing, so every slab is pre-sealed before it ships. For interior granite we recommend resealing every one to two years depending on use. A facade's exposure varies with the elevation and the climate, so ask our specification team about the right resealing routine for your building when you specify the stone.",
        },
        {
          question: "What certification do Pacific facade materials carry?",
          answer:
            "The facade range is CE marked for EU conformity and made under an ISO 9001:2015 quality system in India. Specification samples and project-grade detailing are available through the Pacific specification team, so the documents a facade consultant needs can be supplied with the samples, early in the design rather than at tender.",
        },
      ],
    },
  },
  {
    slug: "flooring",
    name: APPLICATION_NAMES["flooring"],
    badge: "Applications · Architecture",
    title: "Floors that take the traffic and keep the pattern.",
    description:
      "A floor is the largest single surface in any room, and the one that gets walked on ten thousand times a year.",
    space: { name: "Architecture", href: "/spaces/architecture" },
    sections: [
      {
        eyebrow: "Large-format flooring",
        headline: "Fewer joints across a large span.",
        body: "Jumbo slabs cut into large-format tiles put far fewer joints across a lobby or a living floor than standard tiling. The result reads as a stone floor, not a grid of tiles.",
        imageLabel: "Stone flooring",
        ctaLabel: "Explore Granites",
        ctaHref: "/products/granites",
        imageUrl: "/images/spaces/architecture.png",
      },
      {
        eyebrow: "Slip resistance",
        headline: "Specify the finish for the footfall.",
        body: "Polished belongs in dry, low-traffic rooms. For entrances, wet areas and anywhere shoes arrive from outside, a honed, leathered or brushed finish gives grip that a polish cannot.",
        imageLabel: "Floor finish",
        ctaLabel: "Explore finishes",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/stone-finishes-slider-01.webp",
      },
    ],
    collections: [C.granite, C.beyondFinish],
    related: ["staircases", "wall-cladding", "hospitality-interiors"],
  },
  {
    slug: "staircases",
    name: APPLICATION_NAMES["staircases"],
    badge: "Applications · Architecture",
    title: "Treads, risers and stringers from one stone.",
    description:
      "A staircase is the one element people touch, tread on and look up at all at once.",
    space: { name: "Architecture", href: "/spaces/architecture" },
    sections: [
      {
        eyebrow: "Treads and risers",
        headline: "Cut as a set, matched across the flight.",
        body: "Treads and risers cut from the same block run the pattern up the flight instead of restarting at every step. Granite is the specification here: a stair is trafficked, and engineered surfaces are not rated for it.",
        imageLabel: "Stone staircase",
        ctaLabel: "Explore Granites",
        ctaHref: "/products/granites",
        imageUrl: "/demo-rooms/bathroom-03/room.png",
      },
      {
        eyebrow: "Underfoot",
        headline: "3 cm treads, textured nosing.",
        body: "A stair tread spans unsupported and takes concentrated load, so it is the one place we always specify the thickest slab. A honed or leathered surface gives grip where a polish would be a hazard.",
        imageLabel: "Tread detail",
        ctaLabel: "Explore finishes",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/stone-finishes-slider-01.webp",
      },
    ],
    collections: [C.granite, C.beyondFinish],
    related: ["flooring", "wall-cladding", "hospitality-interiors"],
    seo: {
      metaTitle: "Granite Staircases, Treads & Risers | Pacific Surfaces",
      metaDescription:
        "Granite stair treads and risers cut as a set, 3 cm thick, with honed or textured finishes for grip. Natural stone only: quartz is not made for stairs.",
      intro: [
        "A staircase is the one element people touch, tread on and look up at all at once. Every step takes concentrated load at its nosing, shoes bring in grit from outside, and a single worn or slippery tread is noticed every day. The material has to be strong underfoot, safe to walk on, and consistent from the first step to the last.",
        "Pacific specifies granite and Beyond Stone for stairs, and nothing else. Engineered quartz is resin-bound and not rated for trafficked surfaces, so we do not offer it for treads, landings or floors. Granite is a dense natural stone — from 2,600 to 3,250 kg/m³ for the four Landscape Edition granites with technical sheets — and is heat-, scratch- and stain-resistant when sealed. Treads and risers cut from the same block run the pattern up the flight instead of restarting at every step, and the same granite can carry on across the landing and the floors either side.",
        "A stair tread spans unsupported, so it is the one place we always specify the thickest slab: 3 cm treads. Finish is a safety decision as much as a visual one. Polished granite belongs in dry, low-traffic rooms; on a stair, a honed or leathered surface gives grip where a polish would be a hazard. Outdoor steps take the textured finishes of the Landscape Edition — Lapotura, River, Antik, and Flamed & Waterjet. Steps are cut to your plan, and window sills and thresholds come in granite too, so an entrance can be finished in one stone.",
        "Granite is pre-sealed before it ships. Reseal it every one to two years depending on use, and clean it with warm water and a pH-neutral soap rather than acidic cleaners such as vinegar or lemon, which degrade the sealer. To order, send us the stair drawing, or the number of steps and their sizes, through the quote form. Our team confirms the granite, finish and thickness, and puts you in touch with a dealer near you.",
      ],
      specs: [
        {
          label: "Materials",
          value: "Granites and Beyond Stone — no engineered quartz on stairs",
        },
        { label: "Tread thickness", value: "3 cm" },
        {
          label: "Finishes",
          value:
            "Honed or leathered indoors; Lapotura, River, Antik, Flamed & Waterjet outside",
        },
        {
          label: "Cutting",
          value: "Treads and risers cut as a set, to your plan",
        },
        {
          label: "Granite density",
          value: "2,600–3,250 kg/m³ (four Landscape Edition granites)",
        },
        { label: "Care", value: "Pre-sealed; reseal every 1–2 years" },
      ],
      faqs: [
        {
          question: "Is granite good for stairs?",
          answer:
            "Yes. Granite is a dense natural stone, heat-, scratch- and stain-resistant when sealed, and it is the material we specify for every staircase. Treads and risers cut from the same block keep the pattern running up the whole flight, and with honed, leathered or textured finishes the steps give grip that a polished surface cannot.",
        },
        {
          question: "Can quartz be used for stair treads?",
          answer:
            "No. Engineered quartz is bound with resin and is not rated for trafficked surfaces, so we do not offer it for treads, landings or floors — the same rule that keeps it off facades. Stairs are specified in granite or Beyond Stone. Quartz remains a good choice for the walls beside a staircase, where nobody walks on it.",
        },
        {
          question: "What thickness should granite stair treads be?",
          answer:
            "We specify 3 cm treads. A tread spans unsupported between its supports and takes concentrated load at the nosing every time someone steps on it, so it is the one place we always use the thickest slab. Risers carry no load and are cut from the same block so that the pattern matches across the flight.",
        },
        {
          question: "Which finish is best for stone stairs?",
          answer:
            "Not polished. A polish suits dry, low-traffic rooms; on a stair a honed or leathered surface gives grip where a polish would be a hazard. For outdoor steps, the textured finishes of our Landscape Edition — Lapotura, River, Antik, and Flamed & Waterjet — are the usual choice. Our team will advise on the finish for your stair.",
        },
        {
          question: "Can the staircase match the floor?",
          answer:
            "Yes. Cut the treads, risers and landing from the same granite as the floor and the stone runs through the space without a break. Our Landscape Edition covers floors, paving and steps inside and out in eight granites and six finishes, so a stair inside and the steps down to a garden can share one stone.",
        },
        {
          question: "How do I clean and maintain granite stairs?",
          answer:
            "Sweep away grit, which wears any floor, then wipe with warm water and a pH-neutral soap or a stone-safe cleaner. Avoid acidic cleaners such as vinegar, lemon and bleach, which degrade the sealer over time. Every slab is pre-sealed before it ships; reseal every one to two years depending on how much traffic the stair takes.",
        },
      ],
    },
  },
  {
    slug: "dining-and-furniture",
    name: APPLICATION_NAMES["dining-and-furniture"],
    badge: "Applications · Furniture",
    title: "Stone as a piece of furniture, not a building material.",
    description:
      "A dining table, a console, a coffee table — where the slab is the object rather than part of the room.",
    space: { name: "Inspiration", href: "/inspirations/inspiration-gallery" },
    sections: [
      {
        eyebrow: "Centrepiece Couture",
        headline: "Made as one object.",
        body: "Our furniture collection treats the slab as the finished piece: a single top, edges worked on all four sides, and a base detailed to the stone rather than bolted under it.",
        imageLabel: "Stone table",
        ctaLabel: "Explore Centrepiece Couture",
        ctaHref: "/products/centrepiece-couture",
        imageUrl: "/projects/latte-luxe.jpg",
      },
      {
        eyebrow: "Semi-precious",
        headline: "When the piece should be the reason for the room.",
        body: "Agate, amethyst and quartz crystal set into a table top make an object nobody else owns. Backlit, these read as light fittings as much as furniture.",
        imageLabel: "Semi-precious top",
        ctaLabel: "Explore Semi-Precious",
        ctaHref: "/products/semi-precious",
        imageUrl: "/images/products/semi-precious.png",
      },
    ],
    collections: [C.centrepiece, C.semiPrecious, C.quartz, C.granite],
    related: ["kitchen-islands", "bar-counters", "fireplace-surrounds"],
    seo: {
      metaTitle: "Stone Dining Tables & Furniture Tops | Pacific Surfaces",
      metaDescription:
        "Stone dining tables, coffee tables and consoles in quartz, granite and semi-precious stone, made to order with edges worked on every side.",
      intro: [
        "A dining table, a console or a coffee table is where a slab stops being part of the room and becomes an object in it. It is seen from every side, touched at every edge and lived with at close range — plates, glasses, elbows, homework — so the stone has to look finished all the way round and stand up to daily use.",
        "Our Centrepiece Couture collection treats the slab as the finished piece: a single top, edges worked on all four sides, and a base detailed to the stone rather than bolted under it. Each piece is made to order, with the stone, size and base chosen for the room. For a table nobody else owns, Semi-Precious tops set agate, amethyst and quartz crystal into the surface, cast in clear resin and finished to a mirror polish; backlit, they read as light fittings as much as furniture. They handle daily use as a table top, but are slightly more delicate than engineered quartz, so they suit a table that is admired more than worked on.",
        "For a dining table used every day, engineered quartz is the practical choice. It is non-porous, so wine, oil, turmeric and coffee sit on the surface and wipe off rather than soaking in, and it never needs sealing. Quartz comes in 12, 20 and 30 mm: go to 30 mm where the top overhangs its base, or mitre a 20 mm edge to read heavier without the weight. A single slab of 347 × 201 cm / 137 × 79 in is large enough for a long table in one piece. Granite brings one-of-a-kind natural pattern and handles hot dishes better than almost any other surface; it is pre-sealed and should be resealed every one to two years.",
        "Use coasters under hot or wet items as a precaution, clean with warm water and mild soap, and avoid acidic cleaners, which can dull a polish over time. To commission a piece, send us the dimensions, how it will be used and the look you want through the quote form. Our team will propose stone and base options and put you in touch with a dealer near you.",
      ],
      specs: [
        {
          label: "Collections",
          value: "Centrepiece Couture, Semi-Precious, Quartz, Granites",
        },
        { label: "Pieces", value: "Dining tables, coffee tables, consoles" },
        { label: "Quartz thickness", value: "12, 20, 30 mm" },
        {
          label: "Largest one-piece quartz top",
          value: "347 × 201 cm / 137 × 79 in",
        },
        { label: "Edges", value: "Worked on all four sides" },
        {
          label: "Care",
          value: "Quartz never needs sealing; granite reseal every 1–2 years",
        },
      ],
      faqs: [
        {
          question: "Is quartz good for a dining table?",
          answer:
            "Yes, for a table used every day. Engineered quartz is non-porous, so wine, oil, turmeric and coffee wipe off instead of soaking in, and it never needs sealing. It is highly scratch-resistant and holds its polish. Quartz handles everyday heat, but a trivet or coaster under very hot dishes is still good practice, as it is on any premium surface.",
        },
        {
          question: "Quartz or granite for a dining table top?",
          answer:
            "Quartz if you want consistent colour, no sealing and the easiest care. Granite if you want one-of-a-kind natural pattern and the best tolerance of hot dishes; it is naturally porous, so it is pre-sealed before it ships and should be resealed every one to two years. Both take daily family use well. The choice usually comes down to the look.",
        },
        {
          question: "What is Centrepiece Couture?",
          answer:
            "Centrepiece Couture is Pacific's furniture collection: dining tables, coffee tables and statement pieces where the slab is the finished object. Each piece is a single top with edges worked on all four sides and a base detailed to the stone. It is designed and made to order, with options for the stone, the size and the base finish.",
        },
        {
          question: "Are semi-precious stone tables practical?",
          answer:
            "For the right table, yes. Semi-Precious tops are cast from cut and polished agate, amethyst and other stones in clear resin, and they handle daily use as a table top. They are slightly more delicate than engineered quartz under heavy use, so they suit a coffee table, console or occasional dining table better than one that doubles as a work surface.",
        },
        {
          question: "How big can a one-piece stone table top be?",
          answer:
            "In quartz, up to the full slab: 347 × 201 cm / 137 × 79 in. That is large enough for a long dining table with no joint. Choose 30 mm where the top overhangs its base, or a mitred 20 mm edge where you want the look of a thicker slab without the extra weight. Tops are cut to your dimensions.",
        },
        {
          question: "How do I care for a stone dining table?",
          answer:
            "Clean with warm water and mild soap on a soft cloth. Use coasters under hot or wet items as a precaution, and avoid acidic cleaners and abrasive pads, which can dull a polish over time. A quartz top never needs sealing. A granite top is pre-sealed before it ships and should be resealed every one to two years.",
        },
      ],
    },
  },
  {
    slug: "bar-counters",
    name: APPLICATION_NAMES["bar-counters"],
    badge: "Applications · Commercial",
    title: "The counter that takes everything that stains.",
    description:
      "Wine, citrus, spirits and coffee, nightly, on the surface people lean on all evening.",
    space: { name: "Commercial", href: "/spaces/commercial" },
    sections: [
      {
        eyebrow: "Behind the bar",
        headline: "Acid, alcohol and citrus, every night.",
        body: "Low porosity and acid resistance mean a wipe-down at close is the whole maintenance routine. No sealing, no annual refinishing, and no ring left where a glass stood.",
        imageLabel: "Bar top",
        ctaLabel: "Explore Quartz",
        ctaHref: "/products/quartz",
        imageUrl: "/projects/cappuccino-1.jpg",
      },
      {
        eyebrow: "The front",
        headline: "A single face, floor to counter.",
        body: "Large-format slabs run a bar front as one uninterrupted plane, with mitred returns at each end giving it visual mass without the weight of solid stone.",
        imageLabel: "Bar front",
        ctaLabel: "Explore Granites",
        ctaHref: "/products/granites",
        imageUrl: "/projects/cappuccino-3.jpg",
      },
    ],
    collections: [C.quartz, C.eclipse, C.granite, C.exotic, C.semiPrecious],
    related: ["reception-desks", "hospitality-interiors", "backlit-features"],
    seo: {
      metaTitle: "Bar Counter Tops in Quartz & Granite | Pacific Surfaces",
      metaDescription:
        "Bar counter tops and fronts in quartz, granite, Exotic and semi-precious stone. Non-porous quartz never needs sealing; slabs up to 347 × 201 cm.",
      intro: [
        "A bar counter takes everything that stains: wine, citrus, spirits, coffee and syrup, nightly, on the surface people lean on all evening. Glasses are set down wet, ice buckets sweat, and the top is wiped many times a shift. Whether it is in a restaurant, a hotel or a home bar, the counter has to look the same at opening as at close.",
        "Engineered quartz is the working choice. It is non-porous, so spills sit on the surface rather than in it, and a wipe-down at close is the whole maintenance routine: no sealing, no annual refinishing, and no ring left where a glass stood. Exotic designs share the same quartz body with bolder veining and unusual base tones, for a bar that should be the room's main gesture. Eclipse, our inlayered design series, carries its pattern through the slab and is finished with a mitred edge only, so a mitred front continues the design around the corner. Granite brings natural, one-of-one pattern; it is pre-sealed before it ships, and a well-sealed granite top resists oil, wine and citrus.",
        "Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, large enough to run a bar front as one uninterrupted plane, with mitred returns at each end giving it visual mass without the weight of solid stone. Quartz comes in 12, 20 and 30 mm; granite is confirmed per order, commonly 20 and 30 mm, and 30 mm is the usual choice for bar tops. Go thicker where the top overhangs as a leaning ledge, or mitre a 20 mm edge to read heavier. Semi-Precious fronts, lit from behind, make the bar the light source; even light needs an LED plane set back from the stone and a thinner slab, so resolve it at detail design.",
        "Daily care for quartz is warm water and mild soap; keep harsh alkaline or acidic chemicals and abrasive pads off the surface. Reseal granite every one to two years depending on use. Colours on screen are indicative, so approve a physical sample before ordering. Send us the bar drawings through the quote form, and our team will confirm the material, thickness and finish and put you in touch with a dealer near you.",
      ],
      specs: [
        {
          label: "Collections",
          value: "Quartz, Eclipse, Granites, Exotic, Semi-Precious",
        },
        { label: "Quartz slab size", value: "347 × 201 cm / 137 × 79 in" },
        {
          label: "Thickness",
          value: "Quartz 12, 20, 30 mm; granite commonly 20 and 30 mm",
        },
        { label: "Edges", value: "Mitred returns; Eclipse is mitred only" },
        {
          label: "Sealing",
          value: "Quartz never; granite pre-sealed, reseal every 1–2 years",
        },
        {
          label: "Backlighting",
          value: "Semi-Precious fronts, with a set-back LED plane",
        },
      ],
      faqs: [
        {
          question: "What is the best material for a bar counter top?",
          answer:
            "Engineered quartz, for most bars. It is non-porous, so wine, citrus, spirits and coffee sit on the surface and wipe off, and it never needs sealing — a wipe-down at close is the whole routine. Granite suits a bar where natural pattern matters, provided it is kept sealed. Semi-Precious and Exotic designs are for the bar that should be the room's centrepiece.",
        },
        {
          question: "Will wine or citrus stain a quartz bar top?",
          answer:
            "Spills sit on a non-porous quartz surface rather than soaking in, so wine, citrus and coffee wipe off with warm water and mild soap, and a glass leaves no ring. Wipe the top down at close rather than leaving spills overnight, and keep harsh chemicals such as oven cleaner, paint thinner and bleach concentrate off the surface, as they can dull the polish.",
        },
        {
          question: "How thick should a bar counter be?",
          answer:
            "Quartz is made in 12, 20 and 30 mm. A 20 mm top suits a supported run; go to 30 mm where the counter overhangs as a leaning ledge, or mitre a 20 mm edge to read as a heavier slab without the weight. Granite thickness is confirmed per order, commonly 20 or 30 mm, with 30 mm preferred for bar tops.",
        },
        {
          question: "Can a bar front be made from one piece of stone?",
          answer:
            "In most cases, yes. Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, so a bar front can run as one uninterrupted plane from floor to counter. Mitred returns at each end give it the look of a solid block without the weight. Longer bars use book-matched slabs, so the joint sits on the centreline.",
        },
        {
          question: "Can a stone bar counter be backlit?",
          answer:
            "Yes, with a Semi-Precious front. Agate, amethyst and quartz crystal set in clear resin let light through, so a lit bar front reads as a light fitting as much as a counter. Even illumination needs an LED plane set back from the stone, not fixed to it, and a thinner slab than usual, so bring us in before the joinery is made.",
        },
        {
          question: "Is granite suitable for a bar top?",
          answer:
            "Yes. Granite is heat-, scratch- and stain-resistant when properly sealed, and its natural movement makes a bar the design moment. It is naturally porous, so every slab is pre-sealed before it ships; reseal every one to two years, and clean with a pH-neutral soap rather than acidic cleaners, which degrade the sealer over time.",
        },
      ],
    },
  },
  {
    slug: "reception-desks",
    name: APPLICATION_NAMES["reception-desks"],
    badge: "Applications · Commercial",
    title: "The first surface a visitor touches.",
    description:
      "A reception desk is brand collateral that also has to survive being leaned on all day.",
    space: { name: "Commercial", href: "/spaces/commercial" },
    sections: [
      {
        eyebrow: "The desk",
        headline: "One plane, wall to wall.",
        body: "A reception front cut from jumbo slabs runs unbroken across the lobby. Book-matching a long desk turns the one unavoidable joint into the centreline of the composition.",
        imageLabel: "Reception desk",
        ctaLabel: "Explore Quartz",
        ctaHref: "/products/quartz",
        imageUrl: "/images/spaces/commercial.jpg",
      },
      {
        eyebrow: "Wear",
        headline: "Ten thousand hands a year.",
        body: "The desk edge takes rings, bags, badges and elbows all day. Scratch and impact resistance are properties of the material, so it looks the same in year five as on handover.",
        imageLabel: "Desk edge",
        ctaLabel: "Explore Beyond Stone",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/images/professions/collaboration.jpg",
      },
    ],
    collections: [C.quartz, C.eclipse, C.granite, C.beyondFinish],
    related: ["bar-counters", "retail-interiors", "feature-walls"],
    seo: {
      metaTitle: "Reception Desks in Quartz & Granite | Pacific Surfaces",
      metaDescription:
        "Reception desks in quartz, granite and Beyond Stone, cut from slabs of 347 × 201 cm so a long front runs unbroken. Quartz never needs sealing.",
      intro: [
        "A reception desk is brand collateral that also has to survive being leaned on all day. It is the first surface a visitor sees and touches, and its edge takes rings, bags, badges, keys and elbows from opening to close. It has to look composed on the first morning and the same in year five as on handover day.",
        "Engineered quartz is the usual specification. Scratch and impact resistance are properties of the material rather than a coating, and it is non-porous, so coffee and ink wipe off and the surface never needs sealing. Because quartz is engineered, colour matches across every slab, so a long desk, its back wall and any matching cladding read as one. Eclipse, our inlayered design series, carries its pattern through the slab and is finished with a mitred edge only, which gives a desk crisp, continuous corners. Granite and Beyond Stone bring natural character, and they are the materials to use where the desk continues into a stone floor, since quartz is not made for floors.",
        "Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, large enough that a reception front runs unbroken across the lobby. On a desk longer than one slab, book-matching turns the one unavoidable joint into the centreline of the composition. Quartz comes in 12, 20 and 30 mm: a thinner slab keeps a clad front light, and 30 mm, or a mitred 20 mm edge, gives the counter top visual weight. Finish changes how the desk wears: polished pushes colour hardest and wipes clean most easily, while honed and leathered surfaces hide fingerprints better.",
        "Daily care for quartz is warm water and mild soap. Granite is pre-sealed before it ships and should be resealed every one to two years depending on use. Colours on screen are indicative, so approve a physical sample before ordering. Send us the desk drawings through the quote form, and our team will confirm the material, thickness and finish and put you in touch with a dealer near you.",
      ],
      specs: [
        {
          label: "Collections",
          value: "Quartz, Eclipse, Granites, Beyond Stone",
        },
        { label: "Quartz slab size", value: "347 × 201 cm / 137 × 79 in" },
        {
          label: "Thickness",
          value: "Quartz 12, 20, 30 mm; granite commonly 20 and 30 mm",
        },
        {
          label: "Joints",
          value: "Book-matched on the centreline of long desks",
        },
        {
          label: "Finishes",
          value:
            "Polished, honed, leathered and more — depending on the design",
        },
        {
          label: "Care",
          value: "Quartz never needs sealing; granite reseal every 1–2 years",
        },
      ],
      faqs: [
        {
          question: "What is the best material for a reception desk?",
          answer:
            "Engineered quartz, for most lobbies. Scratch and impact resistance are properties of the material, it is non-porous so coffee and ink wipe off, and it never needs sealing. Colour is consistent from slab to slab, so a long desk matches end to end. Granite and Beyond Stone suit a desk that should show natural stone, or one that sits on a stone floor.",
        },
        {
          question: "Can a long reception desk be made without joints?",
          answer:
            "Up to the size of one slab, yes: Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, so most reception fronts run as one unbroken plane. A desk longer than that needs a joint, and book-matching the two slabs places it on the centreline, where it reads as part of the design rather than a break in it.",
        },
        {
          question: "Which finish hides fingerprints on a reception desk?",
          answer:
            "Honed and leathered. A honed surface is matte and hides fingerprints and water marks well, and a leathered surface is gently textured and hides them better still. Polished shows marks sooner but wipes clean the most easily and gives the deepest colour. The finish changes how the desk looks and feels, so choose it from a physical sample.",
        },
        {
          question: "Can the reception desk match the floor and walls?",
          answer:
            "Yes, with the right material for each. Granite and Beyond Stone can run from the desk onto the floor and the walls, inside or out. Quartz can match the desk to a clad back wall, since it is consistent from slab to slab, but it is for interior walls and counters only and is never specified for floors.",
        },
        {
          question: "Is Eclipse suitable for a reception desk?",
          answer:
            "Yes. Eclipse is our inlayered design quartz: the pattern is built through the depth of the slab, so when it is mitred the design continues across the cut face. It is finished with a mitred edge only, which suits a desk with crisp, continuous corners. It is chosen when the desk itself should be the visual focus of the lobby.",
        },
        {
          question: "How do I order a stone reception desk?",
          answer:
            "Send us the desk drawings, or its length, height and depth, through the quote form. Our team confirms the material, thickness, finish and number of slabs, and puts you in touch with a dealer near you. Colours on screen are indicative, so approve a physical sample before the order is placed.",
        },
      ],
    },
  },
  {
    slug: "waterfall-islands",
    name: APPLICATION_NAMES["waterfall-islands"],
    badge: "Applications · Kitchen",
    title: "Carry the stone over the edge and down to the floor.",
    description:
      "A mitred waterfall turns an island into one continuous piece rather than a top sitting on a base.",
    space: { name: "Kitchens", href: "/spaces/kitchens" },
    sections: [
      {
        eyebrow: "The mitre",
        headline: "The vein turns the corner.",
        body: "Because the pattern runs through the full thickness of the slab, a 45-degree mitre carries the veining around the corner instead of stopping it dead at the edge. Cut from one slab, the grain reads continuously from worktop to floor.",
        imageLabel: "Waterfall island",
        ctaLabel: "Explore Quartz",
        ctaHref: "/products/quartz",
        imageUrl: "/demo-rooms/kitchen-02/room.png",
      },
      {
        eyebrow: "Specification",
        headline: "2 cm mitred reads as 4, 6 or 10.",
        body: "The visible edge is a function of the mitre, not the slab: a 2 cm top can present a 100 mm face without the weight or cost of solid stone. Fabrication is exacting, so template early.",
        imageLabel: "Mitred edge",
        ctaLabel: "Explore Fab Creations",
        ctaHref: "/products/fab-creations",
        imageUrl: "/projects/ruskin-kitchen-counter.jpg",
      },
    ],
    collections: [C.quartz, C.eclipse, C.granite, C.exotic],
    related: ["kitchen-islands", "kitchen-countertops", "dining-and-furniture"],
    seo: {
      metaTitle: "Waterfall Islands in Quartz & Granite | Pacific Surfaces",
      metaDescription:
        "Waterfall kitchen islands in quartz, Eclipse, Exotic and granite, mitred so the veining turns the corner. Super-jumbo slabs, cut to your drawing.",
      intro: [
        "A waterfall island carries the worktop over its end and straight down to the floor, so the island reads as one folded piece of stone rather than a top resting on a cabinet. It is the most visible piece of fabrication in a kitchen, and the one where the choice of material and the quality of the joint show most. In an open-plan home it is often the first surface seen from the living room, so it sets the tone for everything around it.",
        "The corner is a 45-degree mitre. Because the pattern in Pacific quartz runs through the full thickness of the slab, the mitre carries the veining round the edge instead of stopping it dead. When the top and the drop are cut from the same slab, the grain reads continuously from worktop to floor. That means planning the cut at slab selection rather than on site, and templating the island early, because the fabrication is exacting.",
        "The mitre also sets the visible thickness. A 2 cm slab mitred at the edge can present a 4, 6 or 10 cm face without the weight or cost of solid stone. Pacific quartz is made in 12, 20 and 30 mm, in super-jumbo slabs of 347 × 201 cm / 137 × 79 in, so a long island top can often be cut in one length with no joint across it.",
        "Choose quartz or Eclipse for a colour that matches slab to slab and never needs sealing; Exotic for bold veining that makes the mitre the point of the island; granite for a natural stone with movement of its own, sealed periodically. Fab Creations, our fabrication service, can cut the top and the drops from your DWG or PDF drawings, and samples of any design can be ordered before you commit. In homes, a lifetime limited warranty against manufacturing defects covers the Aurora, Nebula, Kosmic, Celestia, Luminara and Solid quartz series, and a 10-year limited warranty covers Eclipse.",
      ],
      specs: [
        { label: "Materials", value: "Quartz, Eclipse, Exotic, granite" },
        { label: "Quartz thicknesses", value: "12, 20, 30 mm" },
        {
          label: "Quartz slab size",
          value: "347 × 201 cm / 137 × 79 in (super-jumbo)",
        },
        {
          label: "Corner detail",
          value: "45-degree mitre, veining carried round the edge",
        },
        {
          label: "Visible edge",
          value: "2 cm slab mitred to read as 4, 6 or 10 cm",
        },
        {
          label: "Care",
          value: "Quartz never needs sealing; granite is sealed periodically",
        },
      ],
      faqs: [
        {
          question: "What is a waterfall island?",
          answer:
            "A kitchen island whose worktop continues over one or both ends and down to the floor, joined at the corner with a 45-degree mitre. The result reads as a single continuous piece of stone rather than a top sitting on a base. Cut from one slab, the veining runs from the worktop round the corner and down the side.",
        },
        {
          question: "Is quartz a good material for a waterfall island?",
          answer:
            "Yes. Its pattern runs through the full thickness of the slab, so a mitred corner carries the veining round the edge. It is non-porous, so oil, turmeric and wine wipe off the top, and it never needs sealing. Colour is consistent slab to slab, which matters when the top and both drops have to match.",
        },
        {
          question: "How thick should a waterfall island top be?",
          answer:
            "The visible edge comes from the mitre, not the slab. A 2 cm slab mitred at the corner can read as 4, 6 or 10 cm, without the weight of solid stone. Pacific quartz is made in 12, 20 and 30 mm; go to 3 cm where the top carries an unsupported overhang.",
        },
        {
          question: "Will the veining match where the top meets the side?",
          answer:
            "It can, if the island is planned at slab selection. The top and the drop are cut from the same slab so the grain continues round the mitre. Template early and agree the layout before cutting. With granite, each slab is unique, so choose the slab itself rather than the design name.",
        },
        {
          question: "Quartz or granite for a waterfall island?",
          answer:
            "Quartz gives repeatable colour, a non-porous surface and no sealing, which suits an island that matches other counters in the kitchen. Granite is natural stone with one-of-a-kind movement and handles hot cookware very well, but it is porous and should be resealed every one to two years. Both mitre cleanly.",
        },
        {
          question: "How much does a waterfall island cost?",
          answer:
            "Price depends on the design, the size of the island and the fabrication. A waterfall uses more slab than a flat top, and each mitred corner adds cutting and finishing time. Send us your drawings or dimensions and our team will confirm the slabs needed, the fabrication, freight and price before anything is cut.",
        },
      ],
    },
  },
  {
    slug: "feature-walls",
    name: APPLICATION_NAMES["feature-walls"],
    badge: "Applications · Interiors",
    title: "One wall doing all the talking.",
    description:
      "The wall a room is built around — a lobby, a headboard, a chimney breast, the face behind a bar.",
    space: { name: "Architecture", href: "/spaces/architecture" },
    sections: [
      {
        eyebrow: "Book-matching",
        headline: "Two slabs opened like a book.",
        body: "Consecutive slabs cut from the same block and mirrored make a symmetrical pattern the width of the wall. It is the one detail that reads instantly as stone rather than surface, and it has to be planned at slab selection.",
        imageLabel: "Book-matched wall",
        ctaLabel: "Explore Beyond Stone",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/demo-rooms/wall-cladding-01/room.png",
      },
      {
        eyebrow: "Material",
        headline: "Where the rarest stone earns its place.",
        body: "A feature wall takes no wear and carries no load, which makes it the right home for semi-precious and exotic material too valuable to put on a worktop.",
        imageLabel: "Semi-precious panel",
        ctaLabel: "Explore Semi-Precious",
        ctaHref: "/products/semi-precious",
        imageUrl: "/images/products/semi-precious.png",
      },
    ],
    collections: [
      C.beyondFinish,
      C.semiPrecious,
      C.translucent,
      C.quartz,
      C.eclipse,
      C.granite,
    ],
    related: ["wall-cladding", "backlit-features", "reception-desks"],
    seo: {
      metaTitle: "Feature Walls in Stone & Quartz | Pacific Surfaces",
      metaDescription:
        "Feature walls in book-matched stone, semi-precious, translucent, quartz and granite. Large slabs for fewer joints, cut to your drawings and shipped.",
      intro: [
        "A feature wall is the wall a room is built around: the face of a hotel lobby, the panel behind a bed, a chimney breast, the back of a bar. It takes no wear and carries no load, which is exactly why it can take materials that would be wasted, or at risk, on a worktop. Because it is seen rather than handled, the usual worktop questions of heat, knives and staining fall away, and the decision becomes one of light, pattern and scale.",
        "The detail that reads instantly as stone is book-matching. Consecutive slabs cut from the same block are opened like the pages of a book, so the pattern mirrors across a centre joint and runs symmetrically the width of the wall. It has to be planned at slab selection, not on site. Large formats help: Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, so a wall needs far fewer joints than one built from tiles.",
        "Material is the bigger choice. Semi-precious surfaces are cast from cut and polished agate, amethyst, tiger's eye and rose quartz in clear UV-stable resin, finished to a mirror polish; no two slabs are alike. Translucent surfaces can be lit from behind so the wall becomes the light source. Quartz and Eclipse, made in 12, 20 and 30 mm, give a consistent colour across a long run and never need sealing. Granite and the Beyond Stone finishes, polished, honed, leathered or brushed, bring the movement of natural stone.",
        "Specifying a wall starts with samples, which can be ordered from any design's page. Fab Creations, our fabrication service, cuts cladding panels from your DWG or PDF drawings and agrees each piece before cutting. Finished pieces are crated and shipped to site in India or to any of the 45+ countries Pacific Surfaces supplies.",
      ],
      specs: [
        {
          label: "Materials",
          value:
            "Beyond Stone, Semi-Precious, Translucent, quartz, Eclipse, granite",
        },
        { label: "Quartz thicknesses", value: "12, 20, 30 mm" },
        {
          label: "Quartz slab size",
          value: "347 × 201 cm / 137 × 79 in (super-jumbo)",
        },
        {
          label: "Natural stone finishes",
          value: "Polished, honed, leathered, brushed",
        },
        {
          label: "Pattern options",
          value: "Book-matched from consecutive slabs, or continuous run",
        },
        { label: "Backlighting", value: "Translucent and Semi-Precious" },
      ],
      faqs: [
        {
          question: "What is a book-matched feature wall?",
          answer:
            "Two consecutive slabs cut from the same block, with one turned over so they open like a book. The pattern mirrors across the centre joint, giving a symmetrical design the width of the wall. Because it depends on slabs cut in sequence, book-matching has to be planned when the slabs are selected.",
        },
        {
          question: "Which stone is best for a feature wall?",
          answer:
            "It depends on the effect. Semi-precious and translucent surfaces are made for walls, where their value is seen and not worn. Quartz and Eclipse give a uniform colour across a long wall with no sealing. Granite and the Beyond Stone finishes suit a wall that should read as natural stone, from polished to leathered.",
        },
        {
          question: "Can quartz be used on a wall?",
          answer:
            "Yes, indoors. Wall cladding is one of the uses engineered quartz is cleared for, alongside countertops, islands and vanity tops. It is resin-bound, so it is not used on external walls or facades, where UV and thermal movement would damage it. For an outside wall, specify granite or Beyond Stone instead.",
        },
        {
          question: "Can a feature wall be backlit?",
          answer:
            "Yes, with Translucent or Semi-Precious surfaces. Lit from behind, veining and crystal structure that read as pattern in daylight read as depth instead. The LED plane is set back from the stone rather than fixed to it, so the light is even. Bring us in at detail design, before the joinery is made.",
        },
        {
          question: "How do I care for a semi-precious feature wall?",
          answer:
            "Wipe it with a soft microfibre cloth and warm water, with pH-neutral soap for an occasional deeper clean. Avoid abrasive pads, acidic cleaners and strong solvents, which can dull the resin. Keep it out of sustained direct sun, since UV can yellow some resin systems over years.",
        },
        {
          question: "How many joints will my feature wall have?",
          answer:
            "That depends on the wall's size and the material. Pacific quartz slabs are 347 × 201 cm / 137 × 79 in, large enough to clad many walls with very few joints. On a book-matched wall, the centre joint becomes the axis of the design. Send us the elevation and we will lay out the slabs.",
        },
      ],
    },
  },
  {
    slug: "backlit-features",
    name: APPLICATION_NAMES["backlit-features"],
    badge: "Applications · Interiors",
    title: "Stone lit from behind, not in front.",
    description:
      "Translucent and semi-precious surfaces stop being a surface and become the light source.",
    space: { name: "Inspiration", href: "/inspirations/inspiration-gallery" },
    sections: [
      {
        eyebrow: "Translucent",
        headline: "Depth daylight cannot show.",
        body: "Lit from behind, veining and crystal structure that read as pattern in daylight read as depth instead. Works on a bar front, a reception desk, an island end or a wall panel.",
        imageLabel: "Backlit panel",
        ctaLabel: "Explore Translucent",
        ctaHref: "/products/translucent",
        imageUrl: "/images/products/translucent.jpeg",
      },
      {
        eyebrow: "Building it",
        headline: "The light box is the detail.",
        body: "Even illumination needs an LED plane set back from the stone, not fixed to it, and a thinner slab than you would use elsewhere. Bring us in at detail design — this is one to resolve before the joinery is made.",
        imageLabel: "Backlit detail",
        ctaLabel: "Explore Semi-Precious",
        ctaHref: "/products/semi-precious",
        imageUrl: "/images/products/semi-precious.png",
      },
    ],
    collections: [C.translucent, C.semiPrecious],
    related: ["feature-walls", "bar-counters", "reception-desks"],
    seo: {
      metaTitle: "Backlit Stone Panels & Translucent Walls | Pacific Surfaces",
      metaDescription:
        "Backlit translucent and semi-precious stone for bar fronts, reception desks and wall panels. How the light box is built, which lights to use, and care.",
      intro: [
        "A backlit feature turns a stone surface into the light source. In daylight a translucent slab shows its veining as pattern; lit from behind, the same veining and crystal structure read as depth. It is used on bar fronts, reception desks, island ends and wall panels, and has become a familiar detail in hotel bars and high-end homes.",
        "Two Pacific collections are made for it. Translucent surfaces are made to be backlit, turning a wall, counter or panel into a lit feature. Semi-Precious surfaces are cast from cut and polished pieces of agate, amethyst, tiger's eye, rose quartz and other stones, bound in clear UV-stable resin and finished to a mirror polish. The translucent stones, rose quartz and agate in particular, glow when lit, and because each slab is laid by hand from fragments, no two are the same. Once the resin has cured, each slab is calibrated, polished and quality-checked.",
        "The light box is the detail that makes or spoils the result. Even illumination needs an LED plane set back from the stone, not fixed to the back of it, and a thinner slab than you would use elsewhere. Choose LED lighting, which is low in UV, rather than halogen, because UV can yellow some resin systems over the years. These decisions shape the joinery, so bring us in at detail design, before anything is built.",
        "Backlit stone is feature material, not a working surface. Specify it for fronts, panels and walls, and use a harder-wearing top where people lean, put down glasses and wipe the surface every night. Samples can be ordered from any design's page, and our team can advise on slab choice and the layout of the panels. Neither collection is for floors or outdoor use, and sustained UV, from a south-facing window as much as from outside, is worth avoiding.",
      ],
      specs: [
        { label: "Materials", value: "Translucent, Semi-Precious" },
        {
          label: "Typical uses",
          value: "Bar fronts, reception desk fronts, island ends, wall panels",
        },
        {
          label: "Semi-Precious make-up",
          value: "Cut and polished stone pieces in clear UV-stable resin",
        },
        { label: "Finish", value: "Mirror polish (Semi-Precious)" },
        {
          label: "Lighting",
          value: "LED plane set back from the stone; LED rather than halogen",
        },
        { label: "Not for", value: "Working tops, floors and outdoor use" },
      ],
      faqs: [
        {
          question: "What kind of stone can be backlit?",
          answer:
            "Stone that lets light through. Pacific offers two collections for it: Translucent surfaces, and Semi-Precious surfaces made from pieces of stones such as agate and rose quartz in clear resin. Granite and engineered quartz are not part of the backlit range; specify them for the top or the surround instead.",
        },
        {
          question: "How is a backlit stone wall built?",
          answer:
            "The stone is mounted in front of a light box: an even plane of LEDs set back from the slab, not fixed to it, so the light spreads before it reaches the stone. A thinner slab than usual lets more light through. The spacing and fixings shape the joinery, so resolve them at detail design.",
        },
        {
          question: "What lighting should I use behind backlit stone?",
          answer:
            "LED, which is low in UV, rather than halogen. Set as a plane back from the stone, it gives even light. Low UV matters for resin-bound surfaces such as Semi-Precious, because UV can yellow some resin systems over years. Plan access to the lighting as well, so it can be maintained without removing the stone.",
        },
        {
          question: "Can backlit stone be used as a bar top or counter?",
          answer:
            "We specify it for the front of a bar or desk rather than the working top. Semi-Precious surfaces are slightly more delicate than engineered quartz under heavy use, and a backlit panel is there to be seen, not leaned on. Pair a lit front with a quartz or granite top that takes glasses, spills and nightly cleaning.",
        },
        {
          question: "Is every semi-precious slab different?",
          answer:
            "Yes. Each slab is laid from cut stone fragments sorted by colour and size, so no two arrangements are identical. For a large panel or a matched pair, choose the actual slabs rather than a design name, and see them lit if you can, since backlighting changes how the colour and pattern read.",
        },
        {
          question: "How do I clean a backlit stone panel?",
          answer:
            "Wipe it with a soft microfibre cloth and warm water, with pH-neutral soap for an occasional deeper clean. Avoid abrasive pads, acidic or citrus cleaners, and strong solvents such as acetone, which can dull the resin. The mirror polish needs only light cleaning; heavy scouring does more harm than good.",
        },
      ],
    },
  },
  {
    slug: "retail-interiors",
    name: APPLICATION_NAMES["retail-interiors"],
    badge: "Applications · Commercial",
    title: "Surfaces that sell the thing standing on them.",
    description:
      "Display plinths, cash desks, wall linings and fitting rooms, in spaces refitted more often than they are rebuilt.",
    space: { name: "Commercial", href: "/spaces/commercial" },
    sections: [
      {
        eyebrow: "Display",
        headline: "A quiet ground for loud product.",
        body: "Retail surfaces work hardest when they recede. Honed and matte finishes kill the glare that fights a product under spotlights, and a consistent colour across a rollout keeps every store on brand.",
        imageLabel: "Retail interior",
        ctaLabel: "Explore Quartz",
        ctaHref: "/products/quartz",
        imageUrl: "/images/spaces/commercial.jpg",
      },
      {
        eyebrow: "Rollout",
        headline: "Store forty matches store one.",
        body: "Engineered production means batch consistency across a rollout and across phases years apart — something no quarried stone can promise when a fit-out runs for three years.",
        imageLabel: "Rollout detail",
        ctaLabel: "Talk to us",
        ctaHref: "/contact",
        imageUrl: "/images/professions/services.jpg",
      },
    ],
    collections: [C.quartz, C.eclipse, C.granite, C.beyondFinish],
    related: ["hospitality-interiors", "reception-desks", "feature-walls"],
    seo: {
      metaTitle: "Retail Interiors in Quartz & Granite | Pacific Surfaces",
      metaDescription:
        "Quartz, Eclipse, granite and Beyond Stone for display plinths, cash desks and wall linings, with the batch consistency a multi-store rollout needs.",
      intro: [
        "Retail surfaces do two jobs. They have to look right under spotlights on opening day, and they have to survive the bags, keys, card machines and constant cleaning that follow. Display plinths, cash desks, wall linings and fitting rooms all take that wear, in spaces that are refitted more often than they are rebuilt. A plinth that chips or a counter that stains has to be replaced, and in a chain that cost repeats in every store.",
        "The best retail surface usually recedes. A honed or matte finish removes the glare that fights a product under display lighting, and lets the colour of the merchandise lead. Engineered quartz is non-porous, so drinks, cosmetics and hand marks wipe off and the surface never needs sealing, while its scratch resistance keeps a cash desk edge looking the same years after handover.",
        "For a brand with more than one store, consistency is the deciding factor. Engineered production means the same colour across a rollout, and across phases years apart, which no quarried stone can promise when a fit-out programme runs for three years. Specify the design name and finish on the drawings, and the same surface arrives at every site. Pacific quartz and Eclipse are made in 12, 20 and 30 mm and in slabs of 347 × 201 cm / 137 × 79 in, large enough to run a counter front or a wall lining with few joints.",
        "Quartz is for interiors only. Shop floors, entrance thresholds and anything facing the street are granite or Beyond Stone, the natural-stone families cleared for foot traffic and weather. Fab Creations, our fabrication service, cuts counters, cladding and sills from your DWG or PDF drawings, and finished pieces are crated and shipped to site in India or to any of 45+ countries. Samples can be ordered from any design's page, and the certificates on file include NSF/ANSI 51, CE and ISO 9001:2015.",
      ],
      specs: [
        { label: "Materials", value: "Quartz, Eclipse, granite, Beyond Stone" },
        { label: "Quartz thicknesses", value: "12, 20, 30 mm" },
        {
          label: "Quartz slab size",
          value: "347 × 201 cm / 137 × 79 in (super-jumbo)",
        },
        {
          label: "Finishes for display",
          value: "Honed and matte to reduce glare under spotlights",
        },
        {
          label: "Floors and shopfronts",
          value: "Granite and Beyond Stone only; quartz is indoor only",
        },
        { label: "Certification", value: "NSF/ANSI 51, CE, ISO 9001:2015" },
      ],
      faqs: [
        {
          question: "What is the best surface for a retail cash desk?",
          answer:
            "Engineered quartz suits most cash desks. It is non-porous, so spills and hand marks wipe off without sealing, and its scratch and impact resistance are properties of the material, so the edge takes bags, keys and card machines all day. Granite is an alternative where a natural stone look matters more than colour consistency.",
        },
        {
          question: "Will the colour match across every store in a rollout?",
          answer:
            "With engineered quartz, yes. It is made to a consistent colour, so store forty matches store one, even when phases are years apart. Specify the design name and finish on the drawings. Granite is natural stone and varies between blocks, so it is harder to match across a long programme.",
        },
        {
          question: "Which finish works best under shop lighting?",
          answer:
            "Honed or matte. A polished surface reflects spotlights back at the customer and can compete with the product on display. A matte finish takes the glare out and lets the merchandise lead. Polished still suits a counter or wall meant to catch the eye, away from direct display lighting.",
        },
        {
          question: "Can quartz be used for a shop floor or shopfront?",
          answer:
            "No. Engineered quartz is resin-bound and is specified for interiors only: counters, cladding and fixtures, not floors or anything outside. UV and thermal movement would damage it. For shop floors, entrances and shopfronts, specify granite or Beyond Stone, which are cleared for foot traffic and weather.",
        },
        {
          question: "Can you supply cut pieces for a multi-store fit-out?",
          answer:
            "Yes. Fab Creations, our fabrication service, cuts counters, cladding, sills and more from your DWG or PDF drawings, with each piece agreed before cutting. Finished pieces are crated and shipped to site in India or to any of 45+ countries, with one team from the first sample to the last delivery.",
        },
      ],
    },
  },
  {
    slug: "hospitality-interiors",
    name: APPLICATION_NAMES["hospitality-interiors"],
    badge: "Applications · Commercial",
    title: "Specified across hotels, QSR, hospitals and airports.",
    description:
      "High-traffic interiors where the surface has to look installed-yesterday for a decade.",
    space: { name: "Commercial", href: "/spaces/commercial" },
    sections: [
      {
        eyebrow: "Contract specification",
        headline: "Rated for the traffic it will actually see.",
        body: "Food-contact safe to NSF/ANSI 51 and CE marked. Specified in luxury hotels, QSR chains, hospitals and airports across 45+ countries.",
        imageLabel: "Hospitality interior",
        ctaLabel: "Explore Quartz",
        ctaHref: "/products/quartz",
        imageUrl: "/projects/cappuccino-1.jpg",
      },
      {
        eyebrow: "Consistency at volume",
        headline: "Slab forty matches slab one.",
        body: "A hotel rollout needs the same colour across hundreds of rooms and, often, across phases years apart. Engineered production means batch consistency a quarried stone cannot offer.",
        imageLabel: "Volume install",
        ctaLabel: "Talk to us",
        ctaHref: "/contact",
        imageUrl: "/images/spaces/commercial.jpg",
      },
    ],
    collections: [C.quartz, C.eclipse, C.eco, C.granite],
    related: ["bar-counters", "flooring", "facades"],
    seo: {
      metaTitle: "Hospitality Surfaces in Quartz & Granite | Pacific Surfaces",
      metaDescription:
        "Quartz, Eclipse, Ecosurfaces and granite for hotels, QSR, hospitals and airports. NSF/ANSI 51 and CE, with colour that matches across a rollout.",
      intro: [
        "Hotels, quick-service restaurants, hospitals and airports ask the same thing of a surface: that it looks freshly installed for a decade, under traffic most homes never see. Pacific surfaces are specified in luxury hotels, QSR chains, hospitals and airports across 45+ countries. In those buildings the surfaces that work hardest are in guest bathrooms, bars, reception desks, restaurant counters and lobbies.",
        "Engineered quartz does most of that work. It is non-porous, so wine, coffee, citrus and cosmetics sit on the surface rather than in it, and a wipe-down is the whole maintenance routine: no sealing and no annual refinishing. Its scratch and impact resistance are properties of the material, so a reception desk edge looks the same in year five as on handover. It is certified food-contact safe to NSF/ANSI 51 and CE marked, and ISO 9001:2015 is among the certificates on file.",
        "At volume, consistency matters as much as durability. A hotel needs the same colour across hundreds of rooms and, often, across phases built years apart. Engineered production gives batch consistency a quarried stone cannot: specify the design name and finish, and slab forty matches slab one. Slabs are made in 12, 20 and 30 mm and up to 347 × 201 cm / 137 × 79 in, so long bar runs and reception fronts need few joints. Ecosurfaces are low crystalline silica surfaces, made for safer fabrication and installation.",
        "Quartz is for interiors. Lobby floors, terraces, pool surrounds and facades are granite, the one family Pacific clears for foot traffic and weather. Fab Creations, our fabrication service, cuts vanity tops, counters and cladding from your drawings, and finished pieces are crated for site. Certificates and test results are available for the specification, samples can be sent to your studio or site, and one team handles the project from the first sample to the last delivery, with contacts for India, Europe and the Middle East.",
      ],
      specs: [
        { label: "Materials", value: "Quartz, Eclipse, Ecosurfaces, granite" },
        { label: "Certification", value: "NSF/ANSI 51, CE, ISO 9001:2015" },
        { label: "Quartz thicknesses", value: "12, 20, 30 mm" },
        {
          label: "Quartz slab size",
          value: "347 × 201 cm / 137 × 79 in (super-jumbo)",
        },
        {
          label: "Floors, terraces, pools",
          value: "Granite only; quartz is indoor only",
        },
        { label: "Supply", value: "Made in India, shipped to 45+ countries" },
      ],
      faqs: [
        {
          question: "What is the best surface for hotel bathrooms?",
          answer:
            "Engineered quartz, for vanity tops and wall cladding. It is non-porous, so water, soap and cosmetics wipe off, and it never needs sealing, which matters when housekeeping cleans hundreds of rooms a day. Its consistent colour means every room matches, including rooms added in a later phase.",
        },
        {
          question: "Is quartz safe for restaurant and food-service counters?",
          answer:
            "Yes. Pacific quartz is certified food-contact safe to NSF/ANSI 51 and CE marked. It is non-porous, so there is nowhere for moisture or bacteria to settle, and its acid resistance means citrus, wine and coffee wipe off at close. Use a trivet under sustained high heat, as with any premium surface.",
        },
        {
          question: "Will the colour match across a hotel rollout?",
          answer:
            "Yes. Engineered production gives the same colour across hundreds of rooms and across phases built years apart, something a quarried stone cannot offer. Specify the design name and finish, and slab forty will match slab one. Granite is natural, so it varies between blocks and suits areas where that variation is welcome.",
        },
        {
          question: "What are Ecosurfaces?",
          answer:
            "Ecosurfaces are Pacific's low crystalline silica surfaces, made for safer fabrication and installation without giving up durability or appearance. Like quartz, they are for interiors: counters, vanity tops and cladding. They give a contract specification the same performance as engineered quartz with a lower silica content for the people who cut and fit it.",
        },
        {
          question: "Can quartz be used for hotel floors or pool terraces?",
          answer:
            "No. Engineered quartz is resin-bound and is for interiors that are not walked on. UV degrades the resin outdoors and thermal movement can crack it. For lobby floors, terraces, pool surrounds and facades, specify granite, the family Pacific clears for foot traffic and weather, in a textured finish where grip matters.",
        },
        {
          question: "Which certificates can you provide for a specification?",
          answer:
            "NSF/ANSI 51, CE, ISO 9001:2015, Kosher and an EPD are on file, and each can be read in full on our About page. Test results for quartz and granite are on the Applications page. Samples can be sent to your studio or site, with contacts for India, Europe and the Middle East.",
        },
      ],
    },
  },
  {
    slug: "fireplace-surrounds",
    name: APPLICATION_NAMES["fireplace-surrounds"],
    badge: "Applications · Interiors",
    title: "The one surface in the room that meets fire.",
    description:
      "A hearth and surround has to take direct heat without discolouring or cracking.",
    space: { name: "Inspiration", href: "/inspirations/inspiration-gallery" },
    sections: [
      {
        eyebrow: "Heat",
        headline: "Specify granite at the firebox.",
        body: "Natural granite takes direct radiant heat without discolouring, which is why we specify it closest to the opening. Engineered surfaces belong on the outer surround and hearth, away from sustained direct heat.",
        imageLabel: "Fireplace surround",
        ctaLabel: "Explore Granites",
        ctaHref: "/products/granites",
        imageUrl: "/projects/cappuccino-3.jpg",
      },
      {
        eyebrow: "The chimney breast",
        headline: "Carry the stone to the ceiling.",
        body: "A full-height chimney breast in one slab turns the fireplace into the room's anchor. The same material as the hearth, running unbroken from floor to ceiling.",
        imageLabel: "Chimney breast",
        ctaLabel: "Explore Beyond Stone",
        ctaHref: "/products/facades-and-finishes",
        imageUrl: "/demo-rooms/wall-cladding-01/room.png",
      },
    ],
    collections: [C.granite, C.beyondFinish],
    related: ["wall-cladding", "dining-and-furniture", "flooring"],
    seo: {
      metaTitle: "Granite Fireplace Surrounds & Hearths | Pacific Surfaces",
      metaDescription:
        "Granite fireplace surrounds, hearths and chimney breasts, with Beyond Stone finishes. Why granite goes nearest the fire, and how to care for it.",
      intro: [
        "A fireplace surround is the one surface in a room that meets fire. The hearth and the stone around the opening take radiant heat every time the fire is lit, and they have to do it for years without discolouring or cracking, while also being the visual anchor of the room.",
        "That is why we specify natural granite at the firebox. Granite formed under enormous heat, and it takes direct radiant heat without discolouring. It is not indestructible: sudden thermal shock or sustained extreme heat can cause hairline fractures over time. Install it to the fireplace or stove maker's instructions, including their clearances to combustible and non-combustible materials, and follow local building rules. The stone should never be the thing that sets those distances. Engineered quartz is resin-bound, and a naked flame or extreme heat can discolour it, so we keep it away from the firebox.",
        "Above the hearth, the surround can carry on to the ceiling. A full-height chimney breast in the same granite as the hearth, running unbroken from floor to ceiling, turns the fireplace into the room's centrepiece. Book-matched slabs, cut in sequence from one block and mirrored, give a symmetrical face either side of the opening. Granite is natural stone with one-of-a-kind veining, so choose the slabs themselves, not only the name, when the pattern has to line up. The Beyond Stone finishes change the character: polished for full depth of colour, honed for a calm matte face that hides marks, leathered for a tactile texture that hides smudges, brushed for a subtle directional grain.",
        "Granite is porous, so it benefits from sealing. Pacific pre-seals every slab before shipping, and we recommend resealing every one to two years. Clean with warm water and a pH-neutral or stone-safe cleaner, and avoid acidic products, which wear the sealer. Fab Creations, our fabrication service, cuts granite hearths and cladding from your DWG or PDF drawings.",
      ],
      specs: [
        { label: "Materials", value: "Granite, Beyond Stone" },
        {
          label: "At the firebox",
          value: "Natural granite, nearest the opening",
        },
        {
          label: "Granite thickness",
          value: "Confirmed per order, commonly 20 and 30 mm",
        },
        { label: "Finishes", value: "Polished, honed, leathered, brushed" },
        {
          label: "Clearances",
          value: "As set by the fireplace or stove maker and local rules",
        },
        { label: "Care", value: "Pre-sealed; reseal every one to two years" },
      ],
      faqs: [
        {
          question: "Is granite good for a fireplace surround?",
          answer:
            "Yes. Natural granite takes direct radiant heat without discolouring, which is why we specify it closest to the firebox. It is still natural stone, so sudden thermal shock or sustained extreme heat can cause hairline fractures over time. Install it to the fireplace maker's instructions and it will serve as both hearth and surround.",
        },
        {
          question: "Can quartz be used around a fireplace?",
          answer:
            "We do not specify engineered quartz at the firebox. Quartz is resin-bound, and a naked flame or extreme heat can discolour it. For the hearth and the stone around the opening, use granite, which formed under heat and takes it without discolouring. Beyond Stone finishes give granite a range of looks, from polished to leathered.",
        },
        {
          question: "How far should stone be from the firebox?",
          answer:
            "Follow the clearances set by the maker of your fireplace, stove or insert, and your local building rules. Those figures depend on the appliance, not the stone, so we do not set them. Share the appliance's installation instructions with your fabricator and installer before the surround is drawn.",
        },
        {
          question: "Which finish is best for a granite hearth?",
          answer:
            "Polished shows the full depth of the stone's colour and suits a formal room. Honed is matte and hides marks and smudges well. Leathered adds a tactile texture that hides smudges entirely, and brushed gives a subtle directional grain. All use the same cleaning routine.",
        },
        {
          question: "Does a granite fireplace need sealing?",
          answer:
            "Yes, periodically. Granite is naturally porous. Pacific pre-seals every slab before shipping, and we recommend resealing every one to two years depending on use. Clean with warm water and a pH-neutral or stone-safe cleaner, and avoid vinegar, lemon and bleach, which wear the sealer.",
        },
        {
          question: "Can the stone run from the hearth to the ceiling?",
          answer:
            "Yes. A full-height chimney breast in the same granite as the hearth turns the fireplace into the room's anchor. Book-matched slabs, cut in sequence from one block and mirrored, give a symmetrical face either side of the opening. Plan the slabs at selection so the pattern lines up across the joints.",
        },
      ],
    },
  },
];

export function applicationBySlug(slug: string): Application | undefined {
  return APPLICATIONS.find((a) => a.slug === slug);
}
