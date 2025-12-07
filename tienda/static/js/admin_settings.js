// admin_settings.js - maneja tema y persistencia para admin personalizado
document.addEventListener('DOMContentLoaded', function(){
    // apply class to body when on admin-dashboard pages
    if (window.location.pathname.indexOf('/admin-dashboard') === 0) {
        document.body.classList.add('admin-dashboard');
    }

    // If there is a theme selector in the page, wire it
    const themeBtns = document.querySelectorAll('[data-admin-theme]');
    const darkToggle = document.getElementById('adminDarkToggle');

    const applyLocal = (theme, dark) => {
        document.documentElement.classList.remove('theme-soft','theme-normal','theme-vivid');
        document.documentElement.classList.add('theme-'+theme);
        if(dark) document.documentElement.classList.add('admin-dark'); else document.documentElement.classList.remove('admin-dark');
    };

    // Load saved from server by fetching endpoint
    fetch('/admin-dashboard/settings/get/').then(r=>r.json()).then(json=>{
        if(json.success){
            applyLocal(json.theme || 'normal', !!json.dark);
        }
    }).catch(()=>{});

    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                // Does this cookie string begin with the name we want?
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }

    function saveSettings(theme, dark){
        const csrftoken = getCookie('csrftoken');
        fetch('/admin-dashboard/settings/save/', {
            method: 'POST',
            headers: {'Content-Type':'application/json', 'X-CSRFToken': csrftoken || ''},
            body: JSON.stringify({ theme: theme, dark: !!dark })
        }).then(r=>r.json()).then(json=>{
            // optionally show notification
        }).catch(()=>{});
    }

    themeBtns.forEach(btn=>{
        btn.addEventListener('click', function(){
            const theme = this.getAttribute('data-admin-theme');
            applyLocal(theme, document.documentElement.classList.contains('admin-dark'));
            saveSettings(theme, document.documentElement.classList.contains('admin-dark'));
        });
    });

    if(darkToggle){
        darkToggle.addEventListener('click', function(){
            const isDark = document.documentElement.classList.toggle('admin-dark');
            saveSettings((document.documentElement.classList.contains('theme-vivid') ? 'vivid': document.documentElement.classList.contains('theme-soft') ? 'soft' : 'normal'), isDark);
        });
    }

    // Image inputs: automatic client-side resize for better uploads
    document.querySelectorAll('input[type=file]').forEach(function(inp){
        inp.addEventListener('change', function(){
            const file = this.files[0];
            if(!file || !file.type.startsWith('image/')) return;
            const maxW = 1600;
            const reader = new FileReader();
            reader.onload = function(e){
                const img = new Image(); img.onload = function(){
                    const canvas = document.createElement('canvas');
                    const scale = Math.min(1, maxW / img.width);
                    canvas.width = img.width * scale; canvas.height = img.height * scale;
                    const ctx = canvas.getContext('2d'); ctx.drawImage(img,0,0,canvas.width, canvas.height);
                    canvas.toBlob(function(blob){
                        const newFile = new File([blob], file.name, { type: file.type });
                        const dataTransfer = new DataTransfer(); dataTransfer.items.add(newFile);
                        inp.files = dataTransfer.files;
                    }, file.type, 0.9);
                }; img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    });

    /* Cropper integration: for inputs that have attribute data-crop="true" */
    let currentCropInput = null;
    let cropperInstance = null;
    const cropperModalEl = document.getElementById('cropperModal');
    const cropperModal = cropperModalEl ? new bootstrap.Modal(cropperModalEl) : null;
    const cropperImage = document.getElementById('cropperImage');

    document.querySelectorAll('input[type=file][data-crop="true"]').forEach(function(inp){
        inp.addEventListener('change', function(){
            const file = this.files[0];
            if(!file || !file.type.startsWith('image/')) return;
            currentCropInput = inp;
            const reader = new FileReader();
            reader.onload = function(e){
                if(cropperImage) cropperImage.src = e.target.result;
                // show modal
                if(cropperModal) cropperModal.show();
                // init cropper after shown
                setTimeout(()=>{
                    if(cropperInstance) cropperInstance.destroy();
                    cropperInstance = new Cropper(cropperImage, { aspectRatio: NaN, viewMode:1, autoCropArea:0.9 });
                }, 300);
            };
            reader.readAsDataURL(file);
        });
    });

    // Confirm crop
    const cropConfirmBtn = document.getElementById('cropperConfirm');
    if(cropConfirmBtn){
        cropConfirmBtn.addEventListener('click', function(){
            if(!cropperInstance || !currentCropInput) return;
            cropperInstance.getCroppedCanvas().toBlob(function(blob){
                const fileName = (currentCropInput.files[0] && currentCropInput.files[0].name) || 'cropped.png';
                const newFile = new File([blob], fileName, { type: blob.type });
                const dt = new DataTransfer(); dt.items.add(newFile);
                currentCropInput.files = dt.files;
                // trigger change so previews update
                currentCropInput.dispatchEvent(new Event('change'));
                if(cropperModal) cropperModal.hide();
                if(cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }
            }, 'image/png');
        });
    }
});
