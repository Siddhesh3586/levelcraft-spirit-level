// LevelCraft motion: machined plates drop in with a heavy settle, the tool
// beam slides in like it was placed on the bench. No-op without GSAP or
// with reduced motion; never hides content.
(function(){
  if (!window.gsap || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.from(".tool", {x:-60, rotation:-1.2, opacity:0, duration:.9, ease:"back.out(1.4)"});
  gsap.from(".hero > *", {y:26, opacity:0, duration:.7, stagger:.09, ease:"power3.out"});
  document.querySelectorAll(".plate,.panel").forEach((el,i)=>{
    gsap.from(el,{y:34,opacity:0,rotation:i%2? .6:-.6,duration:.65,ease:"back.out(1.8)",
      scrollTrigger:{trigger:el,start:"top 92%"}});
  });
})();
