import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,signOut,reload} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
const auth=getAuth(initializeApp({apiKey:"AIzaSyAh7nSd5szySNnOaLxNo2yGWBwmJx2c7I8",authDomain:"ccc-cosmic-broadcast-network.firebaseapp.com",projectId:"ccc-cosmic-broadcast-network",appId:"1:317799195252:web:f92bd63d593d82b25ee721"},"gro-poetry"));
const $=id=>document.getElementById(id),msg=s=>$('member-status').textContent=s,email=()=>$('member-email').value.trim(),password=()=>$('member-password').value;
function render(u){const ok=!!u?.emailVerified;$('poetry-membership').hidden=ok;$('poetry-member-content').hidden=!ok;$('member-verify').hidden=!u||ok;if(ok){$('member-label').textContent='Signed in as '+u.email;$('member-subscribe').href='mailto:greenroseorganizations@gmail.com?subject='+encodeURIComponent('Subscribe to Cosmic Poetry updates')+'&body='+encodeURIComponent('I consent to receive poetry and Green Rose community email updates at '+u.email+'. I understand I can unsubscribe at any time.');}else msg(u?'Check your inbox and verify your email, then tap the verification button.':'Create a free account or sign in.');}
async function run(fn){msg('Working…');try{await fn();render(auth.currentUser);}catch(e){msg('Unable to complete request: '+(e.code||'Please try again.'));}}
$('member-register').onclick=()=>run(async()=>{if(!email()||password().length<6)throw Error('Invalid details');const c=await createUserWithEmailAndPassword(auth,email(),password());await sendEmailVerification(c.user);});
$('member-login').onclick=()=>run(()=>signInWithEmailAndPassword(auth,email(),password()));
$('member-reset').onclick=async()=>{try{await sendPasswordResetEmail(auth,email());msg('If an account exists, a reset email has been requested.');}catch{msg('Enter your email and try again.');}};
$('member-resend').onclick=()=>run(()=>sendEmailVerification(auth.currentUser));
$('member-refresh').onclick=()=>run(()=>reload(auth.currentUser));
$('member-logout').onclick=()=>run(()=>signOut(auth));
onAuthStateChanged(auth,render,()=>msg('Membership service unavailable. Please try again later.'));
