import React from "react";

// 🖼️ Replace with your actual image URLs
const ACM_LOGO_URL = "https://djacm.netlify.app/static/media/DJACMLOGO.bc49dd31.png";
const QR_CODE_URL = "https://chart.googleapis.com/chart?chs=300x300&cht=qr&chl=https%3A%2F%2Fforms.gle%2FXA6YQoJbpSzWF2oV7";
const F1_BG_URL = "https://audiclubna.org/wp-content/uploads/2025/03/ACNA-Watermark-with-Other-Source-7-5-1024x569.png";

const COLORS = {
  crimson: "#DC143C",
  grayish: "#1E1E1E",
  lightGray: "#C0C0C0",
  white: "#FFFFFF",
  gold: "#FFD700",
};

export default function EventLandingPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        fontFamily: "'Poppins', sans-serif",
        background: `linear-gradient(180deg, ${COLORS.grayish} 40%, ${COLORS.crimson} 100%)`,
        color: COLORS.white,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Import Google Font */}
      <style>
  {`
    @import url('https://fonts.googleapis.com/css2?family=BBH+Sans+Bartle&family=Bebas+Neue&display=swap');
  `}
  
  {`
    @import url('https://fonts.googleapis.com/css2?family=BBH+Sans+Bartle&family=Bebas+Neue&family=Audiowide&display=swap');
  `}

</style>


      {/* F1 Watermark */}
      <img
        src={F1_BG_URL}
        alt="F1 Watermark"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: 0.12,
          zIndex: 0,
        }}
      />

      {/* ACM Logo */}
      <img
        src={ACM_LOGO_URL}
        alt="ACM Logo"
        style={{
          position: "absolute",
          top: "20px",
          right: "30px",
          width: "120px",
          zIndex: 3,
          transition: "transform 0.3s ease",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
      />

      {/* Main Section */}
      <section
        style={{
          position: "relative",
          zIndex: 2,
          textAlign: "center",
          padding: "100px 20px 60px",
        }}
      >
        {/* Subtitle */}
        <h3
          className="fade-in"
          style={{
            letterSpacing: "2px",
            color: COLORS.gold,
            fontWeight: 500,
            marginBottom: "10px",
            fontSize: "1.05rem",
          }}
        >
          An ACM Series
        </h3>

       {/* DIGIHUNT */}
<h1
  style={{
    fontFamily: "'BBH Sans Bartle', sans-serif",
    fontSize: "5rem",
    fontWeight: "900",
    textShadow: "3px 3px 10px rgba(0,0,0,0.5)",
    lineHeight: "1",
  }}
>
  <span style={{ color: COLORS.white }}>DIGI</span>
  <span style={{ color: COLORS.crimson }}>HUNT</span>
</h1>


        {/* 6.0 with shadow */}
        <div
          style={{
            fontSize: "3rem",
            fontWeight: "800",
            color: COLORS.white,
            marginTop: "4px",
            fontFamily: "'BBH Sans Bartle', sans-serif",
            textShadow: "2px 2px 6px rgba(0,0,0,0.5)",
          }}
        >
          6.0
        </div>

        {/* Register Now */}
        <p
          className="fade-in-delay"
          style={{
            fontSize: "3rem",
            margin: "20px 0",
            color: COLORS.lightGray,
            letterSpacing: "1.5px",
          }}
        >
          Register Now!!!
        </p>

        {/* QR Code */}
        <img
          src={QR_CODE_URL}
          alt="QR Code"
          className="fade-in-delay"
          style={{
            width: "140px",
            margin: "15px auto",
            borderRadius: "12px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
          }}
        />
{/* Optional: Prize Pool */}
<div
  style={{
    fontFamily: "'Bebas Neue', sans-serif",
    fontSize: "2rem",
    color: COLORS.gold,
    marginTop: "25px",
    fontWeight: 600,
  }}
>
  🏆 Prize Pool:
</div>

        {/* 15K with box */}
        <div
          style={{
            fontSize: "2.2rem",
            fontWeight: "900",
            color: COLORS.crimson,
            marginTop: "8px",
            padding: "8px 28px",
            borderRadius: "12px",
            display: "inline-block",
            textShadow: "0 0 6px rgba(255,52,76,0.5)",
            background: "rgba(255,255,255,0.08)",
          }}
        >
          15K
        </div>

        {/* Bottom Section - Quote + Time */}
        <div
          style={{
            width: "90%",
            maxWidth: "900px",
            margin: "40px auto 20px auto",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {/* Bottom Quote */}
<div
  style={{
    textAlign: "center",
    fontSize: "2rem",
    fontFamily: "'Audiowide', cursive",  // new font for quote
    fontWeight: "600",
    marginBottom: "20px",
    textShadow: "2px 2px 6px rgba(0,0,0,0.5)",
    lineHeight: "1.2",
  }}
>
  <span style={{ color: COLORS.crimson, textShadow: "2px 2px 6px rgba(0,0,0,0.7)" }}>Fuel</span> your thrill,{" "}
  <span style={{ color: COLORS.crimson, textShadow: "2px 2px 6px rgba(0,0,0,0.7)" }}>game</span> your skill!
</div>

          {/* Time Section */}
          <div
            style={{
              textAlign: "center",
              fontSize: "1.2rem",
              fontWeight: "700",
              color: COLORS.white,
              marginTop: "25px",
              textShadow: "1px 1px 4px rgba(0,0,0,0.5)",
            }}
          >
            From 11:00 AM onwards, <span style={{ color: COLORS.gold }}>race till your fuel runs dry!</span>
          </div>
        </div>
      </section>

      {/* Animations & Responsiveness */}
      <style>
        {`
          .fade-in {
            opacity: 0;
            animation: fadeIn 1.5s ease forwards;
          }
          .fade-in-delay {
            opacity: 0;
            animation: fadeIn 2s ease forwards;
            animation-delay: 0.6s;
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @media (max-width: 768px) {
            h1 { font-size: 3rem !important; }
            p { font-size: 1.1rem !important; }
            img[alt="QR Code"] { width: 120px !important; }
          }
          @media (max-width: 480px) {
            h1 { font-size: 2.4rem !important; }
            .glow-amount { font-size: 1.8rem !important; }
          }
        `}
      </style>
    </div>
  );
}

