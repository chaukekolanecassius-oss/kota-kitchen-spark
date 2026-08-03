import { useState, useEffect, useMemo, useCallback, memo } from "react";

const words = [
  "Sphatlho / Kota",
  "Fresh & Fast",
  "Made With Love",
  "Kasi Flavor",
  "Best in Town",
  "Always Fresh",
  "Your Number 1 Kota Spot",
  "Kasi Style Delights",
  "Kasi Street Taste",
  "Kasi Inspired Meals",
  "Kasi Craving Fix",
  "Kasi Flavor Punch",
  "Kasi Loaded Goodness",
  "Kasi Hunger Buster",
  "Kasi Quality Bites",
  "Kasi Local Favorites",
  "Kasi Proud Recipes",
  "Ultimate Kota Experience",
  "Taste the Township Magic",
  "Home of Authentic Kota",
  "Your Daily Kota Stop",
  "Flame-Grilled Goodness",
  "Crispy, Fresh & Delicious",
  "Built With Love",
  "Big Portions, Big Smiles",
  "Bold Taste, Bold City",
  "The Real Kasi Bite",
  "Where Flavor Lives",
  "Happiness in Every Bite",
  "The Art of Kota Making",
  "Comfort Food Reloaded",
  "True SA Street Flavor",
  "Snack Time Upgraded",
  "Big Taste, Small Price",
  "Flavor That Feels Like Home",
  "The Perfect Kota Combo",
  "Locally Made, Loved by All"
];

const TypewriterText = memo(() => {
  const [displayText, setDisplayText] = useState("");
  const [wordIndex, setWordIndex] = useState(() => Math.floor(Math.random() * words.length));
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  const currentWord = words[wordIndex];

  useEffect(() => {
    let rafId: number;
    let timeoutId: ReturnType<typeof setTimeout>;
    
    const animate = () => {
      timeoutId = setTimeout(() => {
        if (!isDeleting) {
          if (charIndex < currentWord.length) {
            setDisplayText(currentWord.slice(0, charIndex + 1));
            setCharIndex(c => c + 1);
          } else {
            timeoutId = setTimeout(() => setIsDeleting(true), 1300);
            return;
          }
        } else {
          if (charIndex > 0) {
            setDisplayText(currentWord.slice(0, charIndex - 1));
            setCharIndex(c => c - 1);
          } else {
            setIsDeleting(false);
            let newIndex;
            do {
              newIndex = Math.floor(Math.random() * words.length);
            } while (newIndex === wordIndex);
            setWordIndex(newIndex);
          }
        }
      }, isDeleting ? 50 : 80);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
    };
  }, [charIndex, isDeleting, wordIndex, currentWord]);

  const coloredText = useMemo(() => {
    const fullWordsArr = currentWord.split(" ");
    
    if (fullWordsArr.length === 1) {
      return <span className="text-kota-green-light animate-glow-pulse">{displayText}</span>;
    }
    
    const lastWordStart = currentWord.lastIndexOf(fullWordsArr[fullWordsArr.length - 1]);
    const restPart = currentWord.slice(0, lastWordStart);
    const displayLength = displayText.length;
    
    if (displayLength <= restPart.length) {
      return <span className="text-white">{displayText}</span>;
    }
    
    return (
      <>
        <span className="text-white">{displayText.slice(0, restPart.length)}</span>
        <span className="text-kota-green-light animate-glow-pulse">{displayText.slice(restPart.length)}</span>
      </>
    );
  }, [displayText, currentWord]);

  return (
    <span className="inline-block min-w-[10ch]">
      {coloredText}
      <span className="animate-pulse border-r-[3px] border-kota-green-light ml-1">&nbsp;</span>
    </span>
  );
});

TypewriterText.displayName = "TypewriterText";

export default TypewriterText;
