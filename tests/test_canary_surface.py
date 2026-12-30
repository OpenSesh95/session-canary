import os,unittest
class T(unittest.TestCase):
 def test_manifest(self): self.assertTrue(os.path.exists('harness.manifest.yaml'))
 def test_freshness_doc(self): self.assertTrue(os.path.exists('docs/FRESHNESS.md'))
if __name__=='__main__': unittest.main()
