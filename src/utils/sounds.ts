// Free sound effect URLs (using generic placeholders for now, can be updated with real ones)
const SOUNDS = {
  FOUR: 'https://assets.mixkit.co/active_storage/sfx/2012/2012-preview.mp3', // Cheer
  SIX: 'https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3', // Big Cheer
  WICKET: 'https://assets.mixkit.co/active_storage/sfx/2014/2014-preview.mp3', // Ohh
  BOUNDARY: 'https://assets.mixkit.co/active_storage/sfx/2015/2015-preview.mp3'
};

export const playSound = (type: keyof typeof SOUNDS) => {
  const audio = new Audio(SOUNDS[type]);
  audio.play().catch(e => console.log('Audio play failed', e));
};
