import { useState } from "react";
import { ArrowRight } from "lucide-react";

const FAQS = [
  {
    id: "speed",
    index: "01",
    tag: "0–60 MPH · 3.4 SEC",
    question: "How fast is the Kinetic M4 from 0 to 60 mph and flat out?",
    stat: "180 MPH TOP",
    answer:
      "With Launch Control engaged and the 8-speed M Steptronic calibration, the M4 Competition hits 60 mph in 3.4 seconds and pulls cleanly to an electronically governed 180 mph with the M Driver's Package.",
    preview: "/car-video-ref.png",
  },
  {
    id: "engine",
    index: "02",
    tag: "S58 INLINE-6",
    question: "What makes the S58 twin-turbo engine different from a standard turbo six?",
    stat: "503 HP · 479 LB-FT",
    answer:
      "Derived from the M4 GT3 race program, the 3.0-liter S58 uses a closed-deck crankcase, forged crankshaft, 3D-printed cylinder head cores, and dual mono-scroll turbos with a track-baffled oil sump.",
    preview: "/car-cutout.png",
  },
  {
    id: "weight",
    index: "03",
    tag: "CFRP & CARBON",
    question: "How much weight does the carbon-fiber package save?",
    stat: "-45 LBS UNSPRUNG & ROOF",
    answer:
      "The exposed CFRP roof lowers the center of gravity, while the M Carbon bucket seats shave 21 lbs alone—paired with forged 826M wheels and carbon-ceramic rotors to sharpen turn-in response.",
    preview: "/car-video-ref.png",
  },
  {
    id: "brakes",
    index: "04",
    tag: "THERMAL STABILITY",
    question: "Are the M Carbon-Ceramic brakes built for repeated track laps?",
    stat: "400MM · 6-PISTON",
    answer:
      "Yes. 400mm cross-drilled carbon-ceramic front discs and 6-piston fixed calipers resist thermal fade past 1,000°C, giving consistent pedal bite lap after lap while cutting rotating mass.",
    preview: "/car-cutout.png",
  },
  {
    id: "chassis",
    index: "05",
    tag: "M TRACTION CONTROL",
    question: "Can you tune how much slip the rear axle allows on tarmac?",
    stat: "10-STAGE TRACTION",
    answer:
      "M Traction Control lets you dial rear-wheel slip across 10 discrete stages, working alongside Adaptive M Suspension dampers and the Active M Differential for surgical balance.",
    preview: "/car-cutout.png",
  },
];

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>("speed");

  return (
    <section className="faq-section" id="faq">
      <div className="faq-inner">
        <div className="faq-header">
          <p className="eyebrow">
            <span className="eyebrow-line" /> 03 / SPECIFICATIONS & ANSWERS
          </p>
          <h2>Frequently Asked</h2>
        </div>

        <div className="faq-list">
          {FAQS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`faq-row ${isOpen ? "faq-row-open" : ""}`}
              >
                <button
                  type="button"
                  className="faq-trigger"
                  onClick={() =>
                    setOpenId((curr) => (curr === item.id ? null : item.id))
                  }
                  aria-expanded={isOpen}
                >
                  <div className="faq-meta">
                    <span className="faq-index">{item.index}</span>
                    <span className="faq-tag">{item.tag}</span>
                  </div>

                  <span className="faq-question">{item.question}</span>

                  <div className="faq-right">
                    <span className="faq-stat">{item.stat}</span>
                    <ArrowRight
                      size={16}
                      className={`faq-arrow ${isOpen ? "faq-arrow-open" : ""}`}
                    />
                  </div>

                  {/* Floating preview image on hover (Spyker reference style) */}
                  <div className="faq-hover-preview" aria-hidden="true">
                    <img src={item.preview} alt="" />
                  </div>
                </button>

                <div className="faq-answer-wrap">
                  <p className="faq-answer">{item.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
