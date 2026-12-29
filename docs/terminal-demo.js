const samples = {
      build: ['build-box', 'pwd', '/home/dev', 'ls workspace', 'build/    scripts/    src/'],
      staging: ['staging', 'hostname', 'staging', 'ls releases', 'current/    previous/'],
      archive: ['archive', 'pwd', '/home/dev', 'ls snapshots', 'daily/    weekly/']
    };
    const buttons = document.querySelectorAll('[data-host]');
    function setText(id, value) {
      document.getElementById(id).textContent = value;
    }
    for (const button of buttons) {
      button.addEventListener('click', () => {
        const [host, first, firstResult, second, secondResult] = samples[button.dataset.host];
        for (const hostButton of buttons) {
          hostButton.setAttribute('aria-pressed', hostButton === button);
        }
        setText('host-label', host);
        for (const position of ['one', 'two', 'three']) {
          setText('prompt-' + position, 'dev@' + host + ':~$');
        }
        setText('command-one', first);
        setText('output-one', firstResult);
        setText('command-two', second);
        setText('output-two', secondResult);
      });
    }
