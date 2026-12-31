# Security

Please do not open a public issue for a security problem. On the repository page, choose **Security**, then **Report a vulnerability**, and include the steps to repeat it. Only the newest version gets fixes.

## How it protects you

- Files are read in the browser. A content security policy blocks requests, outside scripts and forms.
- Text from a file is shown as text, never as page code.
- Only known file names inside an archive are unpacked, with a size limit.
- There is one outside library, [fflate](THIRD-PARTY.md), kept in this repository. Nothing loads from another site.
