/**
 * Intro copy for five product category landing pages, rendered under the
 * product grid: a heading, paragraphs, and short Q&As (plain headed text,
 * not FAQ schema). Keys match the /products/<slug> routes.
 *
 * Every fact is taken from existing site copy: category.ts heroes,
 * learn/[topic] TOPIC_COPY, lib/faqs.ts, data/applications.ts, data/store.ts,
 * lib/application-rules.ts, sustainability and certifications copy,
 * professionals/applications and where-to-buy. No silica figure is given.
 */
export const CATEGORY_COPY: Record<
  string,
  {
    heading: string;
    paragraphs: string[];
    qas: { question: string; answer: string }[];
  }
> = {
  ecosurfaces: {
    heading: "Low silica surfaces from across our collections",
    paragraphs: [
      "Ecosurfaces is the Pacific Surfaces range of low crystalline silica surfaces. It is not a separate collection with a look of its own. Each product stays in the collection it belongs to and is marked as an Ecosurface, and this page gathers them in one place, so you choose a colour and design as you would anywhere else on the site, knowing every result is one of our low silica surfaces.",
      "Low silica matters most in the workshop and on site. Ecosurfaces are made for safer fabrication and installation environments, without giving up durability or appearance. Their crystalline silica content has been tested by SGS, and the range is documented in an Environmental Product Declaration that anyone can read in full.",
      "Use an Ecosurface wherever you would use a Pacific surface of the same material. Engineered quartz is specified for interiors: kitchen countertops, islands, vanity tops, backsplashes, wall cladding and table tops. It is not for terraces, paving or exterior sills, where we specify natural granite instead. Because the range draws on several collections, it spans a variety of colours and designs, so you can start from the look you want. Each product page lists the finishes, thicknesses and slab sizes that design comes in.",
      "Care follows the material. Pacific quartz is non-porous and never needs sealing: day-to-day cleaning is mild soap and water with a soft cloth. To see a colour in person, order a sample from its product page, or find a dealer, distributor or kitchen and interior studio near you in India by city, area or PIN code.",
    ],
    qas: [
      {
        question: "What does low silica mean for Ecosurfaces?",
        answer:
          "Ecosurfaces are low crystalline silica surfaces, and their crystalline silica content has been tested by SGS. We describe them as low silica, not silica-free. The aim is a safer environment for the people who cut, finish and install the stone, with no compromise on durability or appearance.",
      },
      {
        question: "Is Ecosurfaces a separate collection?",
        answer:
          "No. Ecosurfaces products belong to their own collections and are marked as Ecosurfaces, so this page brings them together. A colour you find here is the same product you would find in its parent collection, with the same specifications and care guidance set out on its product page.",
      },
      {
        question: "Is the range independently documented?",
        answer:
          "Yes. The Ecosurfaces range is documented in an Environmental Product Declaration, which sits with our sustainability information and can be read in full. Architects and specifiers who need more detail on a particular product in the range can contact our team.",
      },
      {
        question: "Can Ecosurfaces be used outdoors?",
        answer:
          "Engineered quartz, including quartz in the Ecosurfaces range, is specified for interiors only: kitchens, bathrooms and indoor wall cladding. For terraces, paving, steps and exterior sills we specify natural granite, and for facades, Beyond Stone large-format panels.",
      },
    ],
  },

  vanity: {
    heading: "Quartz vanity tops made for the bathroom",
    paragraphs: [
      "Pacific Vanity is our bathroom line: vanity tops and complete vanities in engineered quartz, designed around bathroom geometry rather than cut to kitchen rules. Each top is fabricated to your basin and tap layout, edge-profiled to sit neatly against wall cladding, and made with the splash upstand cut from the same slab so the joint disappears.",
      "A vanity top meets water every morning, then soap, toothpaste, hair oil, cosmetics and hard-water salts. Engineered quartz is non-porous, so these sit on the surface instead of soaking in, and it needs no sealing. It is certified food-contact safe to NSF/ANSI 51, a higher bar than a bathroom will ask of it. Pacific Vanity suits single and double vanities, powder rooms, hotel bathrooms and spas.",
      "Choose a colour, then a size and a finish. Single-basin tops come in lengths from 30 to 72 inches and double-basin tops in 60 or 72 inches, at depths of 20, 22 or 24 inches, or cut to a size of your own. Finishes are Polished, Suede, Leathered and Matte. The basin can be an Integra basin made from the same slab, or the top can be cut for a counter-top basin.",
      "Daily care is warm water and mild soap or a pH-neutral cleaner, with a soft cloth. Wipe off hair dye, nail polish and acetone-based removers as soon as you see them. Vanities, vanity tops and integrated quartz sinks can be ordered through our online store with no payment taken: our team confirms quantities, freight and price before anything ships. You can also find a dealer near you in India.",
    ],
    qas: [
      {
        question: "Can the basin be part of the vanity top?",
        answer:
          "Yes. Our Integra basins are fabricated from the same slab as the top, so the surface runs from the counter down into the bowl as one continuous piece. There is no metal rim, no silicone bead and no lip where dirt collects, and nothing to fail and start leaking later.",
      },
      {
        question: "Which finish should I choose for a vanity top?",
        answer:
          "Polished gives depth and easy cleaning; Matte gives a calm, glare-free surface; Suede or Leathered add texture and show fewer water marks. All carry the same stain and scratch resistance. The finish changes how the colour reads and how the top feels, not how it performs.",
      },
      {
        question: "Does a quartz vanity top need sealing?",
        answer:
          "No. Engineered quartz is non-porous, so water marks, toothpaste and cosmetics wipe off rather than soaking in, and it never needs sealing. Natural marble stains from soap and toothpaste and granite needs periodic sealing; a quartz top keeps the same finished look with far less upkeep.",
      },
      {
        question: "How is a vanity top priced and ordered?",
        answer:
          "Price depends on the design, the size and the fabrication: cut-outs, edge profile and upstand all count. We do not take payment online. Add what you need to the cart and place the order, and our team confirms quantities, freight and price before anything ships.",
      },
    ],
  },

  translucent: {
    heading: "Translucent surfaces for backlit walls and counters",
    paragraphs: [
      "Translucent is a line of its own: surfaces made to be lit from behind. With light behind it, the veining and crystal structure that read as pattern in daylight read as depth instead. The panel stops being a surface lit from the front and becomes the light source in the room, turning a wall, counter or panel into a lit feature.",
      "It is a feature material rather than a working surface or a floor, and it is specified for interiors. Typical uses are bar fronts, reception desks, the end of a kitchen island, wall panels and feature walls. A feature wall takes no wear and carries no load, which makes it the natural place for a stone chosen for the way light passes through it.",
      "Choosing a translucent surface starts with how it will be lit. Even illumination needs an LED plane set back from the stone, not fixed to it, and a thinner slab than you would use elsewhere. The light box is the detail that decides the result, so bring us in at detail design, before the joinery is made, and the stone, lighting and fixings can be resolved together.",
      "Each colour has its own product page with its specification. From there you can order a sample to judge the stone, or find a Pacific Surfaces dealer, distributor or kitchen and interior studio near you in India by city, area or PIN code. For a lit wall, bar or counter on a larger project, contact our team early in the design.",
    ],
    qas: [
      {
        question: "What makes a surface translucent?",
        answer:
          "Light passes through it. Lit from behind, a translucent surface shows veining and depth that daylight alone cannot reveal, so the stone reads as a source of light rather than a surface. In daylight the same panel reads as pattern; the backlight is what brings out its depth.",
      },
      {
        question: "Where are translucent surfaces used?",
        answer:
          "As feature material in interiors: backlit walls, bar fronts, reception desks, island ends and wall panels. Translucent is not a working surface or a floor. It suits places that take little wear and carry no load, where the stone and the light behind it are the point of the design.",
      },
      {
        question: "How should a backlit panel be built?",
        answer:
          "Use an LED plane set back from the stone rather than fixed to it, so the light falls evenly, and a thinner slab than you would use elsewhere. The light box is the detail that matters, so involve us at detail design, before the joinery is made.",
      },
      {
        question: "Can translucent surfaces be used outdoors?",
        answer:
          "No. Translucent surfaces are specified for interiors. For outdoor work such as terraces, paving, steps and exterior sills we specify natural granite, and for facades, Beyond Stone large-format panels. Indoors, translucent works on walls, bars and counters where it can be lit from behind.",
      },
    ],
  },

  exotic: {
    heading: "The Exotic Collection, chosen for pattern and tone",
    paragraphs: [
      "The Exotic Collection brings together our rarest designs: limited-run slabs hand-picked for unusual veining, tone or movement that catalogue product cannot match. Expect bold veining, unusual base tones such as deep blacks, warm taupes and blush pinks, and patterns that feel sculpted rather than printed, for projects where standard catalogue product does not go far enough.",
      "Exotic designs share the same engineered-quartz body as Pacific's standard line, with the same daily-use durability and the same heat and stain resistance. The aesthetic is the difference, not the performance. Like all our engineered quartz they are for interiors: kitchen countertops and islands, vanity tops, backsplashes, wall cladding and table tops, wherever the pattern is meant to be noticed first.",
      "Specify by design name. Within a single design, slabs match consistently, so naming the design in your specification keeps every slab, and any later replenishment order, in step. Between designs, each Exotic style is a distinct pattern, so choose with the whole space in mind: an island, a long counter or a clad wall shows more of a design's movement than a small top. Exotic designs sit slightly above the standard quartz range because of their more complex pattern engineering and pigment formulations.",
      "Care is the same as for our standard quartz. Clean with warm water and mild soap on a soft cloth; the surface is non-porous and never needs sealing. Avoid abrasive scourers, strong alkaline cleaners and acidic chemicals, and put hot pans on a trivet to protect the polish and pigment depth. For current pricing in your region, talk to your dealer or contact us.",
    ],
    qas: [
      {
        question: "Is each Exotic slab unique?",
        answer:
          "Within a single design, slabs are highly consistent, which is the strength of engineered quartz. Between designs, every Exotic style is its own distinct pattern. Pair the design name to your specification to guarantee a match across several slabs and across later orders.",
      },
      {
        question: "Are Exotic designs heat- and stain-resistant?",
        answer:
          "Yes. They share the same engineered-quartz body as our standard line, with the same daily-use durability profile. Use a trivet for sustained high heat. Daily care is warm water and mild soap, and the non-porous surface never needs sealing.",
      },
      {
        question: "How do Exotic designs compare on price?",
        answer:
          "Exotic designs sit slightly above the standard quartz range, because their patterns need more complex engineering and pigment formulations. Prices vary by region, so talk to your dealer or contact us for current pricing where you are.",
      },
      {
        question: "What happens if an Exotic slab is damaged?",
        answer:
          "A Pacific-certified fabricator can cut out and replace the affected section, sourcing from the same design name to keep the pattern continuous. Because slabs within a design match consistently, the repair can be made with stone from a later order.",
      },
    ],
  },

  integra: {
    heading: "Integra basins made from the same slab",
    paragraphs: [
      "Integra is our line of quartz sinks and basins made to join the countertop without a visible break. The basin is fabricated from the same slab as the top it sits in, so the surface runs from the counter down into the bowl as one continuous piece of one material, with no metal rim, no silicone bead and no lip where dirt collects.",
      "Most Integra basins go into the bathroom, built into Pacific Vanity tops for single and double vanities. The same fabrication makes a kitchen sink from a worktop slab: heat and impact resistance are properties of the material, so the bowl is as tough as the counter it came from. With no seam between basin and top, there is nothing to fail and start leaking later.",
      "Choose a basin colour that matches the top for a single continuous surface, or a contrasting one. In our online store, integrated quartz sinks come in lengths of 24, 36, 48 and 60 inches and widths of 18, 20 and 22 inches, or cut to a size of your own, in Polished, Suede, Leathered or Matte finishes. Installation should be done by a qualified fabricator.",
      "The basin is cared for the same way as the top around it. Wash it with warm water and mild soap, and for mineral build-up use a stone-safe limescale remover. Avoid abrasive scouring pads, harsh acid cleaners and bleach left to soak; no sealing is needed. Order through the store, where no payment is taken and our team confirms quantities, freight and price, or find a dealer in India.",
    ],
    qas: [
      {
        question: "What is an Integra basin made of?",
        answer:
          "Engineered quartz, from the same slab as the countertop it sits in. When the colours match, the counter and basin look like a single continuous surface. Because it is one material throughout, the basin is non-porous and cared for exactly like the top.",
      },
      {
        question: "Is there a joint between the basin and the top?",
        answer:
          "No visible one. The surface runs from the counter into the bowl as one piece, with no metal rim, no drop-in lip and no silicone bead to discolour or replace. That also means there is nothing to fail and start leaking later.",
      },
      {
        question: "Can Integra be used in a kitchen?",
        answer:
          "Yes. The same fabrication makes a kitchen sink from your worktop slab. Heat and impact resistance are properties of the material, so the bowl is as tough as the counter it came from. As engineered quartz, it is for indoor kitchens, not outdoor ones.",
      },
      {
        question: "How do I clean an Integra basin?",
        answer:
          "Use warm water and mild soap every day. For mineral build-up around the tap, use a stone-safe limescale remover. Avoid abrasive scouring pads, harsh acid cleaners and bleach left to soak: the same care rules as the countertop. The basin never needs sealing.",
      },
    ],
  },
};
