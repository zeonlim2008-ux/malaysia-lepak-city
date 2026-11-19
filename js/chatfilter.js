// Chat swear filter, shared by the game (browser) and server/server.js (Node).
// Rude words are masked with *, but the meme chat-wheel phrases are sent exactly as they are.
(function(root) {
    const WORDS = ['fuck', 'fck', 'fuk', 'shit', 'bitch', 'bastard', 'asshole', 'cunt', 'dick', 'pussy', 'slut', 'whore', 'nigger', 'nigga', 'puki', 'pukimak', 'pantat', 'kimak', 'keparat', 'sundal', 'jalang', 'bangsat', 'lancau', 'lanjiao', 'chibai', 'cibai', 'kanina', 'knn', 'nabei', 'haramjadah', 'butoh', 'konek', 'kote', 'pepek', 'babi'];
    const STEMS = ['fuck', 'shit', 'bitch', 'cunt', 'pukimak', 'kimak', 'lancau', 'lanjiao', 'chibai', 'cibai', 'nigg', 'asshole', 'haramjadah'];
    // everyday words that merely contain a rude stem (compared after repeated letters are squeezed: shiitake -> shitake)
    const SAFE = new Set(['shitake', 'shitakes', 'shitzu', 'pushit', 'cocktail', 'dickens', 'scunthorpe']);
    // the meme chat wheel (kept in step with hud.js)
    let memes = ['Walaoeh!', 'Apa lanjiao?', 'Alamak!', 'Aiyoh, siao liao', 'Boleh lah!', 'Jom mamak!', 'Gostan sikit!', 'Steady bom bom', 'Cincai lah', 'Kantoi!', 'Haiya, sabar je la', 'Mantap!'];
    const norm = s => s.toLowerCase().replace(/[0@]/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5|\$/g, 's').replace(/7/g, 't');
    function clean(text) {
        const t = String(text || '');
        if (memes.includes(t.trim()))
            return t;
        return t.replace(/[\p{L}\p{N}@$!|]+/gu, w => {
            const n = norm(w).replace(/(.)\1+/g, '$1');
            if (SAFE.has(n))
                return w;
            return (WORDS.some(b => n === b || n === b.replace(/(.)\1+/g, '$1') || n === b + 's') || STEMS.some(b => n.includes(b.replace(/(.)\1+/g, '$1')))) ? w[0] + '*'.repeat(Math.max(2, w.length - 1)) : w;
        }
        );
    }
    const api = {
        clean,
        setMemes(list) {
            memes = (list || []).map(String);
        }
    };
    if (typeof module !== 'undefined' && module.exports)
        module.exports = api;
    else {
        root.MGC = root.MGC || {};
        root.MGC.chatFilter = api;
    }
}
)(typeof window !== 'undefined' ? window : globalThis);
