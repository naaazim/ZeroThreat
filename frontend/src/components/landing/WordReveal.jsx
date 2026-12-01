/** Affiche une phrase mot par mot, chaque mot passant du flou au net. */
function WordReveal({ text }) {
    return text.split(' ').map((word, i) => (
        <span key={`${word}-${i}`}>
            {i > 0 && ' '}
            <span className="reveal-word" style={{ '--i': i }}>{word}</span>
        </span>
    ));
}

export default WordReveal;
