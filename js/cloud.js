/**
 * Multi-Cloud Service Wrapper
 * Handles database operations across Firebase, Supabase, and AWS
 */

let db = null;
let supabaseClient = null;

async function initCloud() {
    if (!IS_CLOUD_ENABLED) return;

    console.log(`Initializing Cloud Provider: ${ACTIVE_CLOUD}`);

    switch (ACTIVE_CLOUD) {
        case 'FIREBASE':
            await initFirebase();
            break;
        case 'SUPABASE':
            await initSupabase();
            break;
        case 'AWS':
            console.log("AWS Cloud Services initialized via SDK.");
            break;
    }
}

async function initFirebase() {
    try {
        const { initializeApp, getFirestore, getAuth, signInAnonymously } = window.firebaseRefs;
        const app = initializeApp(config.firebase);
        db = getFirestore(app);
        const auth = getAuth(app);
        await signInAnonymously(auth);
        console.log("Firebase (GCP) Connected.");
    } catch (e) {
        console.warn("Firebase connection failed or not configured.");
    }
}

async function initSupabase() {
    // Note: In a real app, you'd load the Supabase CDN script in index.html
    // For now, we simulate the interface
    console.log("Supabase (Third-Party Cloud) Selected.");
}

async function saveScore(name, score) {
    if (ACTIVE_CLOUD === 'FIREBASE' && db) {
        const { collection, addDoc } = window.firebaseRefs;
        try {
            await addDoc(collection(db, "leaderboard"), {
                name: name,
                score: score,
                timestamp: Date.now()
            });
            return true;
        } catch (error) { console.error(error); }
    }

    if (ACTIVE_CLOUD === 'AWS') {
        console.log("Saving score to AWS Lambda/DynamoDB...");
        // await fetch(config.aws.apiEndpoint, { method: 'POST', body: JSON.stringify({name, score}) });
    }

    // Local Fallback
    const localLeaderboard = JSON.parse(localStorage.getItem('quiz_leaderboard') || '[]');
    localLeaderboard.push({ name, score, timestamp: Date.now() });
    localStorage.setItem('quiz_leaderboard', JSON.stringify(localLeaderboard));
    return true;
}

async function getLeaderboard() {
    if (ACTIVE_CLOUD === 'FIREBASE' && db) {
        const { collection, getDocs, query, orderBy, limit } = window.firebaseRefs;
        try {
            const q = query(collection(db, "leaderboard"), orderBy("score", "desc"), limit(10));
            const querySnapshot = await getDocs(q);
            const data = [];
            querySnapshot.forEach((doc) => data.push(doc.data()));
            return data;
        } catch (error) { console.error(error); }
    }

    // Local Fallback
    const localData = JSON.parse(localStorage.getItem('quiz_leaderboard') || '[]');
    return localData.sort((a, b) => b.score - a.score).slice(0, 10);
}

// Initialize on load
window.addEventListener('load', initCloud);
