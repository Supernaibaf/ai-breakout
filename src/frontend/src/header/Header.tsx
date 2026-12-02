import styled from 'styled-components';
import logo from '/src/assets/zuhlke-logo-rgb.png';
import {Link} from 'react-router-dom';

const HeaderSection = styled.header`
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem;
    box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
    position: sticky;
    top: 0.5rem;
    background-color: white;
    z-index: 1;
`;

const Logo = styled.img`
    height: 4rem;
    float: left;
`;

const NavLink = styled(Link)`
    text-decoration: none;
    font-weight: bold;
    padding: 0.8rem;
`;

const Title = styled.h1`
    font-size: 1.5rem;
    padding-left: 1rem;
    margin: 0 0 0 0;
    color: var(--secondary);
    @media (max-width: 500px) {
        font-size: 1rem;
    }
`;

const HamburgerMenuPlaceholder = styled.div`
    width: 36px;
    height: 30px;
    padding: 18px;
`;

export default function Header() {
    return (
        <HeaderSection>
            <Link to="/">
                <Logo src={logo} alt="Logo"/>
            </Link>
            <NavLink to="/">
                <Title>Zühlke Hackathon 2026</Title>
            </NavLink>
            <HamburgerMenuPlaceholder />
        </HeaderSection>
    );
}
