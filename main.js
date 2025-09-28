async function main() {
    const screen = document.getElementById('screen');
    const inBox = document.getElementById('inBox');
    const okBtn = document.getElementById('okBtn');
    const restartBtn = document.getElementById('restartBtn');
    restartBtn.hidden = true;

    const v = await QJS.newAsyncContext();

    const qRender = v.newFunction('render', (txt) => {
        screen.textContent = v.dump(txt);
    });
    v.setProp(v.global, 'render', qRender);
    qRender.dispose();

    const qRestart = v.newFunction('restart', cbPtr => {
        const cbPtrDup = cbPtr.dup();
        okBtn.hidden = true;
        restartBtn.hidden = false;
        restartBtn.addEventListener('click', e => {
            okBtn.hidden = false;
            restartBtn.hidden = true;
            v.unwrapResult(v.callFunction(cbPtrDup, v.undefined));
            v.runtime.executePendingJobs();
            cbPtrDup.dispose();
        }, { once: true });
    });
    v.setProp(v.global, 'restart', qRestart);
    qRestart.dispose();

    const qInput = v.newFunction('input', (qPtr, cbPtr) => {
        const question = v.dump(qPtr);
        screen.textContent += question;
        inBox.value = '';
        const cbPtrDup = cbPtr.dup();
        okBtn.addEventListener('click', e => {
            inBox.onkeydown = null;
            const ans = inBox.value;
            const ok = v.newString(ans);
            v.unwrapResult(v.callFunction(cbPtrDup, v.undefined, ok));
            v.runtime.executePendingJobs();
            ok.dispose();
            cbPtrDup.dispose();
        }, { once: true });
        inBox.onkeydown = (e) => {
            if (e.key === 'Enter') {
                inBox.onkeydown = null;
                const ans = inBox.value;
                const ok = v.newString(ans);
                v.unwrapResult(v.callFunction(cbPtrDup, v.undefined, ok));
                v.runtime.executePendingJobs();
                ok.dispose();
                cbPtrDup.dispose();
            }
        };
    });
    v.setProp(v.global, 'input', qInput);
    qInput.dispose();

    const b = await (await fetch('game.bin')).arrayBuffer();
    const result = await v.evalBinaryAsync(b);
    if (result.error) {
        console.error(v.dump(result.error));
    }
}

main();