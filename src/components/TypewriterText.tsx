import { useState, useEffect } from "react";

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

const TypewriterText = () => {
  const [displayText, setDisplayText] = useState("");
  const [wordIndex, setWordIndex] = useState(() => Math.floor(Math.random() * words.length));
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentWord = words[wordIndex];
    
    const timeout = setTimeout(() => {
      if (!isDeleting) {
        setDisplayText(currentWord.slice(0, charIndex + 1));
        setCharIndex(prev => prev + 1);
        
        if (charIndex + 1 === currentWord.length) {
          setTimeout(() => setIsDeleting(true), 1300);
        }
      } else {
        setDisplayText(currentWord.slice(0, charIndex - 1));
        setCharIndex(prev => prev - 1);
        
        if (charIndex <= 1) {
          setIsDeleting(false);
          let newIndex;
          do {
            newIndex = Math.floor(Math.random() * words.length);
          } while (newIndex === wordIndex);
          setWordIndex(newIndex);
          setCharIndex(0);
        }
      }
    }, isDeleting ? 70 : 100);

    return () => clearTimeout(timeout);
  }, [charIndex, isDeleting, wordIndex]);

  // Split text to color last two words
  const getColoredText = () => {
    const wordsArr = displayText.split(" ");
    if (wordsArr.length === 1) {
      return <span className="text-kota-yellow">{displayText}</span>;
    }
    if (wordsArr.length === 2) {
      return (
        <>
          <span className="text-white">{wordsArr[0]}</span> <span className="text-kota-yellow">{wordsArr[1]}</span>
        </>
      );
    }
    const lastTwo = wordsArr.slice(-2).join(" ");
    const rest = wordsArr.slice(0, -2).join(" ");
    return (
      <>
        <span className="text-white">{rest}</span> <span className="text-kota-yellow">{lastTwo}</span>
      </>
    );
  };

  return (
    <span className="inline-block min-w-[10ch]">
      {getColoredText()}
      <span className="animate-pulse border-r-[3px] border-kota-yellow ml-1">&nbsp;</span>
    </span>
  );
};

export default TypewriterText;
