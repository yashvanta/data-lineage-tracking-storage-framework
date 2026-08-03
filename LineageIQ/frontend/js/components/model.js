const Modal = {
  open(id)  { document.getElementById(id)?.classList.add('open'); },
  close(id) { document.getElementById(id)?.classList.remove('open'); },
  openAsset()     { Modal.open('modal-asset'); },
  openTransform() { Modal.open('modal-transform'); },

  async saveAsset() {
    const name = document.getElementById('a-name').value.trim();
    const type = document.getElementById('a-type').value;
    if (!name) return Toast.error('Asset name is required');
    const body = {
      asset_name:     name,
      asset_type:     type,
      schema_name:    document.getElementById('a-schema').value.trim(),
      classification: document.getElementById('a-class').value,
      owner:          document.getElementById('a-owner').value.trim(),
      description:    document.getElementById('a-desc').value.trim(),
    };
    const r = await Api.createAsset(body);
    if (r && r.id) {
      Modal.close('modal-asset');
      Toast.success('Asset created: ' + body.asset_name);
      ['a-name','a-schema','a-owner','a-desc'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      if (document.getElementById('page-assets')?.classList.contains('active')) AssetsPage.load();
      if (document.getElementById('page-dashboard')?.classList.contains('active')) Dashboard.load();
    } else {
      Toast.error('Failed to create asset');
    }
  },

  async saveTransform() {
    const name = document.getElementById('t-name').value.trim();
    if (!name) return Toast.error('Transform name is required');
    const body = {
      transform_name: name,
      transform_type: document.getElementById('t-type').value,
      tool_used:      document.getElementById('t-tool').value.trim(),
      schedule:       document.getElementById('t-schedule').value.trim(),
      owner:          document.getElementById('t-owner').value.trim(),
      description:    document.getElementById('t-desc').value.trim(),
      logic_code:     document.getElementById('t-code').value.trim(),
    };
    const r = await Api.createTransform(body);
    if (r && r.id) {
      Modal.close('modal-transform');
      Toast.success('Saved: ' + body.transform_name);
      ['t-name','t-tool','t-schedule','t-owner','t-desc','t-code'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      if (document.getElementById('page-transforms')?.classList.contains('active')) TransformsPage.load();
    } else {
      Toast.error('Failed to save transformation');
    }
  },
};