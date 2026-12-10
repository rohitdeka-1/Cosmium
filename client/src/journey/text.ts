import { ease, scenes } from "./scenes";
export function sceneText(stage: HTMLElement) {
  const panels = [...stage.querySelectorAll<HTMLElement>(".journey-copy")];
  const words = panels.map(p => [...p.querySelectorAll<HTMLElement>(".journey-word")]);
  const links = [...stage.querySelectorAll<HTMLAnchorElement>(".journey-index a")];
  let active = -1;
  return (index: number, local: number) => {
    if (index!==active) {
      panels.forEach((panel,i)=>{
        panel.inert = i!==index;
        panel.hidden = i!==index;
        if(i===index) links[i].setAttribute("aria-current","step");
        else links[i].removeAttribute("aria-current");
      });
      active=index;
    }
    const enter = index===0 ? 1 : ease(local/.2);
    const exit = index===scenes.length-1 ? 0 : ease((local-.8)/.2);
    panels[index].style.opacity = String(enter*(1-exit));
    panels[index].style.setProperty("--lesson-lift", (110*(1-enter-exit)-local*18)+"px");
    panels[index].style.setProperty("--lesson-turn", (9*(1-enter-exit)-local*4)+"deg");
    panels[index].style.setProperty("--caption-lift", (40*(1-enter-exit))+"px");
    words[index].forEach((word,i)=>{
      const reveal=index===0?1:ease((local-.012*i)/(.2-.012*i));
      word.style.opacity=String(reveal);
      word.style.transform=`translateY(${(1-reveal)*12}px)`;
    });
  };
}
