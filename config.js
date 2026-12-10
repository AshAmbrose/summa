/* Settings for running Summa outside claude.ai (for example on GitHub Pages).
   On claude.ai the page uses the artifact's own database, voice and Claude features instead. */
window.SUMMA_CONFIG = {
  // Feedback from people who aren't signed in to Claude opens an email to this address.
  // Leave it empty to fall back to the phone's share sheet.
  feedbackEmail: 'aambrose29+summa@gmail.com',
  // Shown in Settings so people can find the code.
  repo: 'https://github.com/AshAmbrose/summa',
  // Where the claude.ai version lives. Used for the "Move your progress" note.
  claudeUrl: 'https://claude.ai/artifact/Gvdy4bZENFATGVoypcuBWv'
};
