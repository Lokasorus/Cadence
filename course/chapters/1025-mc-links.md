{"id": "mc-links", "p": "lld", "g": "Machine coding", "title": "URL shortener", "level": "Intermediate", "tags": ["Allocate stable short codes and enforce expiration", "Machine coding"], "prerequisites": "Maps, integer division and HTTP redirects", "related": ["shortener", "mc-scheduler"], "sources": {"URL Shortener System Design - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/system-design-url-shortening-service/", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2026-12-31"}

## Allocate stable short codes and enforce expiration

A campus bulletin needs compact links to approved event pages. Organizers issue several links to the same page with different expiry times. Using the page URL as the identity would make one campaign inherit another's expiry. Assign each issuance its own record with a destination and absolute expiration time.

The exercise limits destinations to two predefined page IDs. Creation rejects unknown pages and expired deadlines before consuming an ID. Lookup distinguishes missing codes from expired ones. Revocation is permanent. Retired codes must never be rebound while printed copies may circulate. The fixture returns a page number. An HTTP adapter would map it to an approved page and issue a temporary redirect with a cache policy consistent with revocation.

## Separate allocation, encoding and resolution

An allocator hands out positive integers. A codec renders an integer using digits, uppercase letters and lowercase letters in that order. Repeated division by 62 removes the least significant digit first. Reverse the collected characters to obtain the normal representation. Different positive integers produce different codes as long as the alphabet and case are preserved.

A repository maps exact codes to records. A resolver checks expiration on every lookup. A cleanup job alone cannot enforce a deadline because it may run late. Compare the current time against the stored deadline even when a row is still present.

```dot
"Approved page + expiry" -> "Reserve integer" -> "Encode base 62"
"Encode base 62" -> "Code registry"
"Lookup code" -> "Code registry"
"Code registry" -> "Check time and status"
"Check time and status" -> {"Active page" "Gone"}
```

## Worked example

Start at 61. Its sole digit is lowercase z. Integer 62 divides into quotient 1 and remainder 0. The next division yields digit 1, so reversing the digits gives 10. Both links target page one. At tick 9 the first works. At tick 10 it expires while the second remains active. Revoke that second code and look it up before its deadline.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <algorithm>
#include <cassert>
#include <string>
using namespace std;
class Links {
    struct Row {int page,end; bool revoked;};
    map<string,Row> rows;
    int next=61;
    string encode(int n){
        string digits="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
        string code;
        do {code+=digits[n%62]; n/=62;} while(n);
        reverse(code.begin(),code.end());
        return code;
    }
public:
    string create(int page,int now,int end){
        if(page<1 || page>2 || end<=now || next>1000000) return "";
        string code=encode(next++);
        rows.emplace(code,Row{page,end,false});
        return code;
    }
    void revoke(string code){
        if(rows.count(code)) rows.at(code).revoked=true;
    }
    int resolve(string code,int now) const{
        if(!rows.count(code)) return -1;
        auto& r=rows.at(code);
        return r.revoked || now>=r.end ? 0 : r.page;
    }
};
int main(){
    Links s;
    assert(s.create(3,0,5).empty());
    auto a=s.create(1,0,10);
    auto b=s.create(1,0,20);
    cout<<a<<" "<<b<<"\n"<<s.resolve(a,9)<<"\n";
    cout<<s.resolve(a,10)<<"\n"<<s.resolve(b,10)<<"\n";
    s.revoke(b);
    cout<<s.resolve(b,11)<<"\n";
    assert(s.resolve("Z",11)==-1);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    record Row(int page,int end,boolean revoked){}
    Map<String,Row> rows=new HashMap<>();
    int next=61;
    String encode(int n){
        String digits="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
        var code=new StringBuilder();
        do {code.append(digits.charAt(n%62)); n/=62;} while(n>0);
        return code.reverse().toString();
    }
    String create(int page,int now,int end){
        if(page<1 || page>2 || end<=now || next>1000000) return "";
        var code=encode(next++);
        rows.put(code,new Row(page,end,false));
        return code;
    }
    void revoke(String code){
        rows.computeIfPresent(code,(k,r)->new Row(r.page(),r.end(),true));
    }
    int resolve(String code,int now){
        Row r=rows.get(code);
        if(r==null) return -1;
        return r.revoked() || now>=r.end() ? 0 : r.page();
    }
    public static void main(String[] args){
        Plan s=new Plan();
        assert s.create(3,0,5).isEmpty();
        var a=s.create(1,0,10);
        var b=s.create(1,0,20);
        System.out.println(a+" "+b);
        System.out.println(s.resolve(a,9));
        System.out.println(s.resolve(a,10));
        System.out.println(s.resolve(b,10));
        s.revoke(b);
        System.out.println(s.resolve(b,11));
        assert s.resolve("Z",11)==-1;
    }
}
```

```text
z 10
1
0
1
0
```

## Reading the result

Zero means gone and minus one means missing. Case folding z to Z changes the key. Keep route matching, database collation and caches case sensitive. The artificial ceiling prevents an integer wrap. A persistent service needs a durable sequence, unique code constraint and an authorization check on revocation. The example assumes serialized calls and authoritative times.

Encoding costs O(log base 62 of the ID). For bounded code lengths, operations take O(log n) in the ordered map or expected O(1) with hashing. The registry retains O(n) records. Compaction can drop expired destinations while preserving a tombstone or an allocator high-water mark. Removing all evidence changes a later result from gone to missing.

## Interview questions

### Why use independent codes for the same page?

Campaigns can expire or be revoked independently. A separate request ID can still make retries of one creation return the same code.

### Is the code a secret?

Sequential values are predictable. The destination must enforce access control for private content. Restrict creation and use a distinct authorization mechanism where required.

### How could caching defeat revocation?

A client caching the redirect may bypass the resolver completely. If immediate checks are required, prevent redirect storage and invalidate service caches. A longer cache duration is a deliberate trade for slower revocation.

## Revision

Encode unique issuance IDs, preserve case and treat expiry and revocation as part of each lookup.
