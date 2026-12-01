function TextLoader({ message = 'Chargement' }) {
    return (
        <div className="loader" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>{message}</span>
        </div>
    );
}

export default TextLoader;
