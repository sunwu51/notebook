module.exports = function keepTemporaryInstanceMetadataInMemory(source) {
  const save = 'this.saveMeta();';
  if (!source.includes(save)) {
    throw new Error('Review ephemeral instance storage after upgrading unkernel-linux-react.');
  }
  return source.replace(save, `if (c.persist) ${save}`);
};
