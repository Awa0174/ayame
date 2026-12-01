import { MathUtils, Vector3, type PerspectiveCamera } from 'three';

// Text supplied by the user. Cue times are seconds into the bundled recording.
const cues = `0.03|Ain't another woman that can take your spot
2.28|My
3.02|
16.48|If I wrote you a symphony
20.56|Just to say how much you mean to me (what would you do?)
24.76|If I told you you were beautiful
28.11|Would you date me on the regular? (tell me, would you?)
32.54|Well, baby, I've been around the world
35.92|But I ain't seen myself another girl (like you)
40.87|This ring here represents my heart
44.71|But there's just one thing I need from you (saying "I do")
48.75|Because I can see us holding hands
52.13|Walking on the beach, our toes in the sand
54.29|I can see us on the country side
55.85|Sitting in the grass, laying side by side
58.26|You can be my baby
59.81|Let me make you my lady, girl, you amaze me
62.48|Ain't gotta do nothin' crazy
63.97|See all I want you to do is be my love (so don't give away)
67.79|My love (so don't give away)
70.11|My love (so don't give away)
71.71|Ain't another woman that could take your spot
74.32|My love (so don't give away)
75.92|My love (so don't give away)
77.59|My love (so don't give away)
79.66|Ain't another woman that could take your spot
82.32|My love, girl, my love, my love
89.48|
96.43|Now if I wrote you a love note
100.25|And made you smile with every word I wrote (what would you do?)
104.50|Would that make you wanna change your scene
108.41|And wanna be the one on my team? (tell me, would you?)
112.44|See what's the point in waiting anymore
116.30|'Cause, girl, I've never been more sure (that, baby, it's you)
120.34|This ring here represents my heart
124.22|And everything that you been waiting for (just saying "I do")
129.27|Because I can see us holding hands
132.23|Walking on the beach, our toes in the sand
134.22|I can see us on the country side
136.13|Sitting in the grass, laying side by side
138.21|You can be my baby
139.84|Let me make you my lady, girl, you amaze me
142.48|Ain't gotta do nothin' crazy
143.50|See all I want you to do is be my love (so don't give away)
147.88|My love (so don't give away)
149.69|My love (so don't give away)
152.05|Ain't another woman that could take your spot
154.42|My love (so don't give away)
155.74|My love (so don't give away)
157.59|My love (so don't give away)
159.64|Ain't another woman that could take your spot
162.31|My love, girl, my love, my love
167.16|
172.49|Aight, it's time to get it, JT
174.65|I don't what you hesitatin' for, man
176.82|
177.82|Shawty cool as a fan, on the move once again
180.04|But he still has fans from Peru to Japan
181.88|Hey, listen, baby, I don't wanna ruin your plan (nah)
184.24|But if you got a man, try to lose him if you can
185.98|'Cause the girls worldwide throw they hands up high
187.84|When you wanna come and kick it with a stand-up guy
190.04|You don't really wanna let the chance go by
191.89|'Cause you ain't been seen with a man so fly
194.09|And, babe, with friends so fly, I can go fly
196.15|Private, 'cause I handle my B.I
198.24|They call me Candle Guy (why?)
200.01|Simply 'cause I am on fire (haha)
202.13|I hate to have to cancel my vacation, so you can't deny
206.16|I'm patient, but I ain't gon' try (nah)
208.25|You don't come, I ain't gon' die
210.15|Hold up, what you mean you can't go? Why? (why?)
212.20|Me and your boyfriend, we ain't no tie (uh-huh)
214.16|You say you wanna kick it when I ain't so high (man)
216.20|Baby, it's obvious that I ain't yo guy
218.29|I ain't gon' lie, I'll fill your space
220.16|And forget your face, I swear I will
221.98|St. Barths, Anguilla, anywhere I chill (nice)
224.17|Just bring with me any pair, I will
226.22|I can see us holding hands
228.12|Walking on the beach, our toes in the sand
229.97|I can see us on the country side
232.26|Sitting in the grass, laying side by side
234.14|You can be my baby
235.76|Let me make you my lady, girl, you amaze me
238.11|Ain't gotta do nothin' crazy
239.96|See all I want you to do is be my love (love)
243.58|My love (love)
246.06|My love (love)
247.95|Ain't another woman that could take your spot
250.52|My love (love)
251.83|My love (love)
253.64|My love (love)
255.80|Ain't another woman that could take your spot
258.68|My love, girl, my love, my love
266.5|`.split('\n').map((line) => {
  const [offset, text] = line.split('|');
  return { start: Number(offset), text };
});

export function createLyrics(layer: HTMLElement, camera: PerspectiveCamera) {
  const front = new Vector3();
  const right = new Vector3();
  const point = new Vector3();
  // Two labels let the previous line finish its arc while the next arrives.
  const labels = Array.from({ length: 2 }, () => {
    const node = document.createElement('p');
    node.className = 'lyric';
    node.hidden = true;
    layer.append(node);
    return { node, index: -1, halfWidth: 0 };
  });
  let viewportWidth = 0;

  return (time: number | null, beat: number, still: boolean) => {
    const next = time === null ? 0 : cues.findIndex(({ start }) => time < start);
    const current = next === -1 ? cues.length - 1 : next - 1;
    const width = layer.clientWidth;
    const height = layer.clientHeight;
    front.set(camera.position.x, 0, camera.position.z).normalize();
    right.set(front.z, 0, -front.x);

    for (const [slot, label] of labels.entries()) {
      const index = current - slot;
      const cue = cues[index];
      const end = cues[index + 1]?.start ?? 276.2;
      if (time === null || !cue?.text || time >= end + 0.6 || (still && slot > 0)) {
        label.node.hidden = true;
        continue;
      }
      const { start, text } = cue;
      const wasHidden = label.node.hidden;
      label.node.hidden = false;
      if (label.index !== index || width !== viewportWidth || wasHidden) {
        label.node.textContent = text;
        label.halfWidth = label.node.offsetWidth / 2;
        label.index = index;
      }

      const phase = MathUtils.clamp((time - start) / (end - start + 0.6), 0, 1);
      const longLine = text.length >= 40;
      const lift = index % 2 === 0 ? 1 : -1;
      // Long lines cover a smaller sweep on an outer arc to give the reader more time.
      const angle = longLine ? lift * (1.86 - phase * 0.86) : -2.0 + phase * 4.3;
      const depth = Math.cos(angle);
      const radius = longLine ? 3.55 : MathUtils.lerp(1.43, 2.25, MathUtils.smoothstep(text.length, 7, 39));
      point.copy(front).multiplyScalar(depth * 1.34).addScaledVector(right, Math.sin(angle) * radius);
      point.y = longLine ? -0.56 + lift * 0.5 + phase * 0.45 : -0.5 + lift * (0.27 + 0.62 * Math.sin(angle));
      point.project(camera);
      const lead = MathUtils.smoothstep(time, start, start + 0.24);
      const tail = 1 - MathUtils.smoothstep(time, end - 0.08, end + 0.6);
      const opacity = lead * tail * (longLine ? 0.9 : 0.35 + 0.65 * MathUtils.smoothstep(depth, -0.5, 0.75));
      const inset = label.halfWidth + 18;
      const x = still ? width / 2 : MathUtils.clamp((0.5 + point.x / 2) * width, inset, width - inset);
      const y = still ? height * 0.85 : MathUtils.clamp((0.5 - point.y / 2) * height, 54, height - 90);
      const scale = still ? 1 : longLine ? 0.94 + depth * 0.028 : 0.78 + (depth + 1) * 0.105 + beat * 0.035;
      label.node.style.opacity = String(still ? lead * tail : opacity);
      label.node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
      label.node.style.zIndex = slot === 0 ? '1' : '0';
    }
    viewportWidth = width;
  };
}
